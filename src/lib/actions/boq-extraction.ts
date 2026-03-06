"use server"

import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { BOQExtractionResponseSchema, BOQExtractionResponse } from "@/lib/schemas/boq-extraction";

export type ExtractionResult = {
    success: boolean;
    data?: BOQExtractionResponse;
    error?: string;
};

/**
 * Extracts BOQ table data from a single image (a page of a BOQ document)
 * using Gemini 2.5 Flash-Lite.
 */
export async function extractBOQPageAction(
    base64Image: string,
    mimeType: string
): Promise<ExtractionResult> {
    try {
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            throw new Error("GEMINI_API_KEY is not configured.");
        }

        const genAI = new GoogleGenerativeAI(apiKey);

        // Default to gemini-2.5-flash-lite for cost-efficiency, fallback to flash if not set
        const modelName = process.env.GEMINI_MODEL_BOQ || "gemini-3.1-flash-lite";

        const model = genAI.getGenerativeModel({
            model: modelName,
            generationConfig: {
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
                                    is_header: { type: SchemaType.BOOLEAN, description: "True if this row is a section heading or class title" },
                                    confidence_score: { type: SchemaType.NUMBER, description: "Confidence in extraction accuracy (0.0 to 1.0)" }
                                },
                                required: ["description", "is_header", "confidence_score"]
                            }
                        }
                    },
                    required: ["rows"]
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

        const result = await model.generateContent([
            prompt,
            {
                inlineData: {
                    data: base64Image,
                    mimeType
                }
            }
        ]);

        const responseText = result.response.text();

        if (!responseText) {
            throw new Error("Empty response received from Gemini.");
        }

        const parsedData = JSON.parse(responseText);

        // Validate the response against our Zod schema
        const validatedData = BOQExtractionResponseSchema.parse(parsedData);

        return {
            success: true,
            data: validatedData
        };

    } catch (error: any) {
        console.error("BOQ Extraction Error:", error);

        // Handle specific Gemini API errors
        if (error.status === 403) {
            return { success: false, error: "API Key is invalid or missing permissions." };
        }
        if (error.status === 429) {
            return { success: false, error: "Rate limit exceeded. Please wait a moment and try again." };
        }

        return {
            success: false,
            error: error.message || "Failed to extract BOQ data from image."
        };
    }
}
