"use server"

import { SchemaType } from "@google/generative-ai";
import { BOQExtractionResponseSchema, BOQExtractionResponse } from "@/lib/schemas/boq-extraction";
import { getGeminiModel, generateContentWithResilience } from "@/lib/ai/gemini-client";
import { computeContentHash, getCachedResult, setCachedResult } from "@/lib/ai/ai-cache";
import { logAIUsage } from "@/lib/ai/ai-audit";
import { createLogger } from "@/lib/logger";
import { requireAuth } from "@/lib/auth-check";

const logger = createLogger('boq-extraction');

export type ExtractionResult = {
    success: boolean;
    data?: BOQExtractionResponse;
    error?: string;
};

/**
 * Extracts BOQ table data from a single image (a page of a BOQ document)
 * using Gemini 3.1 Flash-Lite.
 */
export async function extractBOQPageAction(
    base64Image: string,
    mimeType: string
): Promise<ExtractionResult> {
    try {
        await requireAuth();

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
                                uom: { type: SchemaType.STRING, description: "Unit of measure (e.g., m, nr, sum, t)" },
                                qty: { type: SchemaType.NUMBER, description: "The billed quantity" },
                                rate: { type: SchemaType.NUMBER, description: "The unit rate" },
                                amount: { type: SchemaType.NUMBER, description: "Lump sum amount. Only extract if UOM is sum/p.sum or it's a provisional sum." },
                                is_header: { type: SchemaType.BOOLEAN, description: "True if this row is a section heading or class title" },
                                is_provisional: { type: SchemaType.BOOLEAN, description: "True if this row represents a provisional sum (e.g. UOM is sum or p.sum)" },
                                depth_hint: { type: SchemaType.INTEGER, description: "Hint for nesting depth. 0=Top-level Bill, 1=Class, 2=Sub-section, 3=Item group, 4=Leaf item" },
                                confidence_score: { type: SchemaType.NUMBER, description: "Confidence in extraction accuracy (0.0 to 1.0)" }
                            },
                            required: ["description", "is_header", "is_provisional", "confidence_score"]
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
      4. Note the unit carefully. If the unit is 'sum', 'p.sum', or 'Provisional Sum', set is_provisional to true and extract the total amount into 'amount' instead of qty and rate.
      5. Estimate a 'depth_hint' (0-5) based on visual indentation, font size, and formatting hierarchy. Bill titles are 0, Classes are 1, Sub-sections 2, Item groups 3, Leaf items 4.
      6. Fix any obvious OCR issues (e.g., seeing 'm3' as 'rn3').
      7. Provide a confidence_score between 0.0 and 1.0 for each row depending on how legible it is. Give lower scores (< 0.8) for rows with handwriting or faded text.
    `;

        // --- CACHE CHECK ---
        const contentHash = computeContentHash(base64Image, prompt, model.model);
        const cachedData = await getCachedResult(contentHash);

        if (cachedData) {
            const validationResult = BOQExtractionResponseSchema.safeParse(cachedData);
            if (validationResult.success) {
                void logAIUsage({
                    purpose: "boq", projectId: undefined,
                    fileType: mimeType, fileSizeBytes: Math.round((base64Image.length * 3) / 4),
                    durationMs: 0, success: true, cached: true
                });
                return { success: true, data: validationResult.data };
            }
        }

        const startTime = Date.now();

        const result = await generateContentWithResilience(model, [
            prompt,
            {
                inlineData: {
                    data: base64Image,
                    mimeType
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
        const estimatedSizeBytes = Math.round((base64Image.length * 3) / 4);
        void setCachedResult(contentHash, "boq", validatedData, estimatedSizeBytes);
        void logAIUsage({
            purpose: "boq", projectId: undefined,
            fileType: mimeType, fileSizeBytes: estimatedSizeBytes,
            durationMs, success: true, cached: false
        });

        return {
            success: true,
            data: validatedData
        };

    } catch (error: any) {
        logger.error({ err: error, mimeType }, "BOQ Extraction Error");

        void logAIUsage({
            purpose: "boq", projectId: undefined,
            fileType: mimeType, fileSizeBytes: 0,
            durationMs: 0, success: false, errorMessage: error.message
        });

        // Handle specific Gemini API errors
        if (error.status === 403) {
            return { success: false, error: "API Key is invalid or missing permissions." };
        }
        if (error.status === 429) {
            return { success: false, error: "Rate limit exceeded. Please wait a moment and try again." };
        }

        return {
            success: false,
            error: error.message || "Failed to process the BOQ image"
        };
    }
}
