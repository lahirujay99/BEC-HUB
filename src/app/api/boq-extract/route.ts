import { NextRequest, NextResponse } from "next/server";
import { SchemaType } from "@google/generative-ai";
import { BOQExtractionResponseSchema } from "@/lib/schemas/boq-extraction";
import { getGeminiModel, generateContentWithResilience } from "@/lib/ai/gemini-client";
import { computeContentHash, getCachedResult, setCachedResult } from "@/lib/ai/ai-cache";
import { logAIUsage } from "@/lib/ai/ai-audit";
import { createLogger } from "@/lib/logger";
import { rateLimit } from "@/lib/rate-limit";
import { requireAuth } from "@/lib/auth-check";

const logger = createLogger('boq-extract-api');

// Ensure this route can process large requests
export const maxDuration = 60; // Allow up to 60 seconds for AI processing
export const dynamic = 'force-dynamic'; // Prevent caching

export async function POST(req: NextRequest) {
    try {
        // Enforce Authentication
        try {
            await requireAuth();
        } catch (authError: any) {
            return NextResponse.json({ success: false, error: authError.message || "Unauthorized" }, { status: 401 });
        }
        // Apply rate limiting (e.g., max 5 requests per minute per IP)
        const ip = req.headers.get('x-forwarded-for') || 'anonymous';
        const rl = rateLimit(ip, 5, 60 * 1000); // 5 reqs / 60s
        
        if (!rl.success) {
            logger.warn({ ip }, "Rate limit exceeded for BOQ Extraction");
            return NextResponse.json(
                { success: false, error: "Too many extraction requests. Please wait a minute before trying again." },
                { status: 429 }
            );
        }

        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return NextResponse.json({ success: false, error: "No image file provided." }, { status: 400 });
        }

        if (!file.type.startsWith("image/")) {
            return NextResponse.json({ success: false, error: "Invalid file type. Only images are allowed." }, { status: 400 });
        }

        // Convert the File back to a base64 string for Gemini
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        const base64Image = buffer.toString("base64");

        const model = getGeminiModel("boq", {
            maxOutputTokens: 8192,
            responseMimeType: "application/json",
            responseSchema: {
                type: SchemaType.OBJECT,
                properties: {
                    rows: {
                        type: SchemaType.ARRAY,
                        description: "Array of extracted BOQ rows from top to bottom",
                        items: {
                            type: SchemaType.OBJECT,
                            properties: {
                                cesmm3_code: { type: SchemaType.STRING, description: "The item code (e.g., E324)" },
                                description: { type: SchemaType.STRING, description: "The full description of the work item or heading text" },
                                uom: { type: SchemaType.STRING, description: "Unit of measure (e.g., m, m2, m3, nr, sum, t)" },
                                qty: { type: SchemaType.NUMBER, description: "The billed quantity" },
                                rate: { type: SchemaType.NUMBER, description: "The unit rate" },
                                is_header: { type: SchemaType.BOOLEAN, description: "True if this row is a section heading or class title" },
                                confidence_score: { type: SchemaType.NUMBER, description: "Confidence in extraction accuracy (0.0 to 1.0)" }
                            },
                            required: ["description", "is_header", "confidence_score"]
                        }
                    }
                }
            }
        });

        const prompt = `
            You are an expert construction Quantity Surveyor assisting with data entry.
            Analyze this image of a Bill of Quantities (BOQ) page.
            Extract all line items and section headings from the table.
            
            RULES:
            1. Maintain the exact order of items as they appear on the page from top to bottom.
            2. If a row is a heading (like 'Bill No. 1' or 'Class E - Earthworks'), set is_header to true, and leave uom, qty, and rate empty.
            3. If a row is a priced item, set is_header to false, and extract its code, description, unit (uom), quantity (qty), and rate.
            4. DO NOT extract the total amount column, we will calculate that ourselves (qty * rate).
            5. Fix any obvious OCR issues (e.g., seeing 'm3' as 'rn3').
            6. Provide a confidence_score between 0.0 and 1.0 for each row depending on how legible it is. Give lower scores (< 0.8) for rows with handwriting, faded text, or merged/complex cells.
        `;

        // --- CACHE CHECK ---
        const contentHash = computeContentHash(base64Image, prompt, model.model);
        const cachedData = await getCachedResult(contentHash);

        if (cachedData) {
            const validationResult = BOQExtractionResponseSchema.safeParse(cachedData);
            if (validationResult.success) {
                void logAIUsage({
                    purpose: "boq", projectId: undefined,
                    fileType: file.type || "application/pdf",
                    fileSizeBytes: file.size,
                    durationMs: 0, success: true, cached: true
                });
                return NextResponse.json({ success: true, data: validationResult.data });
            }
        }

        const startTime = Date.now();

        const result = await generateContentWithResilience(model, [
            prompt,
            {
                inlineData: {
                    data: base64Image,
                    mimeType: file.type
                }
            }
        ]);

        const responseText = result.response.text();
        const durationMs = Date.now() - startTime;

        if (!responseText) {
            throw new Error("Empty response received from Gemini.");
        }

        const parsedData = JSON.parse(responseText);

        // Validate the response against our Zod schema
        const validatedData = BOQExtractionResponseSchema.parse(parsedData);

        // --- CACHE SET & AUDIT LOG ---
        void setCachedResult(contentHash, "boq", validatedData, file.size);
        void logAIUsage({
            purpose: "boq", projectId: undefined,
            fileType: file.type || "application/pdf", fileSizeBytes: file.size,
            durationMs, success: true, cached: false
        });

        return NextResponse.json({
            success: true,
            data: validatedData
        });

    } catch (error: any) {
        logger.error({ err: error }, "BOQ Extraction API Error");

        void logAIUsage({
            purpose: "boq", projectId: undefined,
            fileType: "unknown", fileSizeBytes: 0,
            durationMs: 0, success: false, errorMessage: error.message
        });

        if (error.status === 403) {
            return NextResponse.json({ success: false, error: "API Key is invalid or missing permissions." }, { status: 403 });
        }
        if (error.status === 429) {
            return NextResponse.json({ success: false, error: "Rate limit exceeded. Please wait a moment and try again." }, { status: 429 });
        }

        // Return 500 for generic server errors
        return NextResponse.json({
            success: false,
            error: error.message || "Failed to extract BOQ data from image."
        }, { status: 500 });
    }
}
