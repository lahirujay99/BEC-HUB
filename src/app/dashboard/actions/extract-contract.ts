"use server";

import { getGeminiModel, cleanAIJsonResponse, createAIError, generateContentWithResilience } from "@/lib/ai/gemini-client";
import { computeContentHash, getCachedResult, setCachedResult } from "@/lib/ai/ai-cache";
import { logAIUsage } from "@/lib/ai/ai-audit";
import {
    ContractExtractionSchema,
    type ExtractionResponse,
} from "@/lib/schemas/contract-extraction";
import { requireEditor } from "@/lib/auth-check";

const EXTRACTION_PROMPT = `You are a document parser specialized in NWSDB (National Water Supply & Drainage Board) Sri Lanka Award Letters and Variation Orders.

Analyze this document and extract the following fields. Return ONLY valid JSON, no markdown code blocks, no explanations.

Required JSON structure:
{
  "contract_no": "string - Contract number (format like PP/RSC(...)/YYYY/...)",
  "name": "string - Project scope/description (the main work description)",
  "parent_scheme_name": "string - Parent scheme or umbrella project name",
  "client_division": "string - NWSDB division (e.g., RSC Anuradhapura, RSC Colombo)",
  "approving_authority": "string - Authority code (DPC, MPC, PMC, Board)",
  "location": "string - Project location/zone",
  "award_date": "string - Award date in YYYY-MM-DD format",
  "duration_days": "number - Contract duration in days",
  "end_date_target": "string - Target completion date in YYYY-MM-DD format",
  "contract_value": "number - Contract value in LKR (numeric only, no commas)",
  "has_vat": "boolean - Whether VAT applies",
  "contingency_rate": "number - Contingency percentage if mentioned",
  "variation_notes": "string - Any variation or justification notes"
}

Rules:
1. Extract dates in YYYY-MM-DD format
2. Extract contract_value as a plain number (no currency symbols, no commas)
3. If a field is not found, omit it from the response
4. For duration_days, calculate from dates if not explicitly stated
5. Return ONLY the JSON object, nothing else`;

/**
 * SECURITY: Strict PDF file validator
 * Checks extension, MIME type, and size limit
 */
function validatePDF(file: File): void {
    // 1. Check Extension
    if (!file.name.toLowerCase().endsWith('.pdf')) {
        throw new Error("Invalid file: Must be a PDF document");
    }

    // 2. Check MIME Type (more strict than includes)
    if (file.type !== 'application/pdf') {
        throw new Error("Invalid file type: Only PDF documents are accepted");
    }

    // 3. Size Limit (10MB)
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
        throw new Error("File too large: Maximum size is 10MB");
    }
}

/**
 * Server Action: Extract contract data from uploaded PDF using Gemini AI
 */
export async function extractContractData(
    formData: FormData
): Promise<ExtractionResponse> {
    try {
        // SECURITY STEP 1: Verify user is an Editor
        try {
            await requireEditor();
        } catch (error: unknown) {
            const err = error as Error;
            return { success: false, error: err.message };
        }

        // Check API Key
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.error("❌ Config Error: GEMINI_API_KEY is missing in .env.local");
            return { success: false, error: "Server Configuration Error: API Key missing." };
        }

        const file = formData.get("file") as File | null;

        if (!file) {
            return { success: false, error: "No file provided" };
        }

        // SECURITY STEP 2: Strict file validation
        try {
            validatePDF(file);
        } catch (error: unknown) {
            const err = error as Error;
            return { success: false, error: err.message };
        }

        // Convert file to Base64
        const arrayBuffer = await file.arrayBuffer();
        const base64Data = Buffer.from(arrayBuffer).toString("base64");

        const model = getGeminiModel("contract", { responseMimeType: "application/json" });

        // --- CACHE CHECK ---
        const contentHash = computeContentHash(base64Data, EXTRACTION_PROMPT, model.model);
        const cachedData = await getCachedResult(contentHash);

        if (cachedData) {
            // Validate cached data just in case schema changed
            const validationResult = ContractExtractionSchema.safeParse(cachedData);
            if (validationResult.success) {
                // Async audit log for cache hit
                void logAIUsage({
                    purpose: "contract",
                    projectId: undefined,
                    fileType: file.type || "application/pdf",
                    fileSizeBytes: file.size,
                    durationMs: 0,
                    success: true,
                    cached: true
                });
                return { success: true, data: validationResult.data };
            }
        }

        console.log(`📤 Sending PDF (${file.size} bytes) to AI service...`);
        const startTime = Date.now();

        // Send to AI service with the PDF
        const result = await generateContentWithResilience(model, [
            {
                inlineData: {
                    mimeType: "application/pdf",
                    data: base64Data,
                },
            },
            { text: EXTRACTION_PROMPT },
        ]);

        const response = await result.response;
        const text = response.text();
        const durationMs = Date.now() - startTime;

        console.log(`📥 AI Response received in ${durationMs}ms (length: ${text.length} chars)`);

        // Clean the response
        const cleanedText = cleanAIJsonResponse(text);

        // Parse JSON
        let parsedData;
        try {
            parsedData = JSON.parse(cleanedText);
        } catch {
            console.error("❌ Failed to parse Gemini response:", text);

            void logAIUsage({
                purpose: "contract", projectId: undefined,
                fileType: file.type || "application/pdf", fileSizeBytes: file.size,
                durationMs, success: false, errorMessage: "Failed to parse JSON response"
            });

            return {
                success: false,
                error: "Failed to parse AI response. Please enter data manually.",
            };
        }

        // Validate with Zod schema
        const validationResult = ContractExtractionSchema.safeParse(parsedData);

        if (!validationResult.success) {
            console.error("⚠️ Zod validation failed:", validationResult.error);

            void logAIUsage({
                purpose: "contract", projectId: undefined,
                fileType: file.type || "application/pdf", fileSizeBytes: file.size,
                durationMs, success: false, errorMessage: "Zod Schema Validation Failed"
            });

            return {
                success: false,
                error: "Data validation failed. Please enter data manually.",
            };
        }

        console.log("✅ Contract data extracted successfully!");

        // --- CACHE SET & AUDIT LOG ---
        void setCachedResult(contentHash, "contract", validationResult.data, file.size);
        void logAIUsage({
            purpose: "contract", projectId: undefined,
            fileType: file.type || "application/pdf", fileSizeBytes: file.size,
            durationMs, success: true, cached: false
        });

        return { success: true, data: validationResult.data };

    } catch (error: unknown) {
        console.error("❌ Contract extraction error:", error);

        void logAIUsage({
            purpose: "contract", projectId: undefined,
            fileType: "application/pdf", fileSizeBytes: 0,
            durationMs: 0, success: false, errorMessage: (error as Error).message
        });

        return {
            success: false,
            error: createAIError(error),
        };
    }
}
