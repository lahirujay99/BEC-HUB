"use server";

import { GoogleGenerativeAI } from "@google/generative-ai";
import {
    MinExtractionSchema,
    type MinExtractionResponse,
} from "@/lib/schemas/min-extraction";
import { requireEditor } from "@/lib/auth-check";

const EXTRACTION_PROMPT = `You are a document parser specialized in NWSDB (National Water Supply & Drainage Board) Sri Lanka Material Issue Notes (MIN).

Analyze this Material Issue Note image/document and extract ALL fields. Return ONLY valid JSON, no markdown code blocks, no explanations.

Required JSON structure:
{
  "min_number": "string - MIN Number (e.g., 04100-2023-MIN-882)",
  "store_name": "string - Store Name / Issuing Store",
  "requesting_site": "string - Requesting Site/Schema/Scheme (e.g., OIC Pallekelle)",
  "cost_code": "string - Cost Code",
  "issue_date": "string - Issue Date in YYYY-MM-DD format",
  "mr_ref": "string - Material Requisition Reference number",
  "mr_date": "string - MR Date in YYYY-MM-DD format",
  "cost_centre_no": "string - Cost Centre Number",
  "vehicle_no": "string - Vehicle Number",
  "name_of_person": "string - Name of Person collecting materials",
  "purpose": "string - Purpose of issue",
  "generated_by": "string - Name of person who generated/prepared the MIN",
  "approved_by": "string - Name of person who approved the MIN",
  "grand_total": "number - Grand Total value in LKR (numeric only, no currency symbols)",
  "line_items": [
    {
      "sl_no": "number - Serial number",
      "item_code": "string - Item/Store code",
      "description": "string - Full item description (e.g., 'PE PIPE 225 MM DIA SDR 17 12M PIPE')",
      "unit": "string - Unit of measurement (e.g., Nos, Meters, Kg, Bags)",
      "quantity": "number - Quantity issued",
      "unit_rate": "number - Unit rate in LKR (numeric only)",
      "total_value": "number - Total value for this line (qty × rate, numeric only)",
      "ac_code": "string - Account Code"
    }
  ]
}

Rules:
1. Extract dates in YYYY-MM-DD format. If date format is DD/MM/YYYY or DD.MM.YYYY, convert it
2. Extract all numeric values as plain numbers (no currency symbols, no commas)
3. If a field is not found or illegible, OMIT it from the response
4. Extract ALL line items from the table, even if some columns are empty
5. For Sri Lankan numbers, the decimal separator is "." — handle "1,500.00" as 1500.00
6. Look carefully at handwritten text — do your best to read it
7. Return ONLY the JSON object, nothing else`;

/**
 * Validate uploaded file (images + PDFs accepted for MIN extraction)
 */
function validateFile(file: File): void {
    const allowedTypes = [
        'image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/heic',
        'application/pdf'
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Invalid file type. Accepted: JPEG, PNG, WebP, HEIC, PDF");
    }

    // 15MB limit for images
    const MAX_SIZE = 15 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
        throw new Error("File too large: Maximum size is 15MB");
    }
}

/**
 * Server Action: Extract MIN data from an uploaded image/PDF using Gemini AI
 */
export async function extractMinData(
    formData: FormData
): Promise<MinExtractionResponse> {
    try {
        // SECURITY: Verify user is an Editor
        try {
            await requireEditor();
        } catch (error: unknown) {
            const err = error as Error;
            return { success: false, error: err.message };
        }

        // Check API Key
        const apiKey = process.env.GEMINI_API_KEY;
        if (!apiKey) {
            console.error("❌ Config Error: GEMINI_API_KEY is missing");
            return { success: false, error: "Server Configuration Error: API Key missing." };
        }

        const file = formData.get("file") as File | null;
        if (!file) {
            return { success: false, error: "No file provided" };
        }

        // Validate file
        try {
            validateFile(file);
        } catch (error: unknown) {
            const err = error as Error;
            return { success: false, error: err.message };
        }

        // Convert file to Base64
        const arrayBuffer = await file.arrayBuffer();
        const base64Data = Buffer.from(arrayBuffer).toString("base64");

        // Determine MIME type
        const mimeType = file.type || 'image/jpeg';

        // Initialize Gemini AI
        const genAI = new GoogleGenerativeAI(apiKey);
        const model = genAI.getGenerativeModel({
            model: "gemini-2.5-flash",
            generationConfig: { responseMimeType: "application/json" }
        });

        console.log(`📤 Sending MIN (${file.type}, ${(file.size / 1024).toFixed(1)}KB) to Gemini...`);

        // Send to Gemini
        const result = await model.generateContent([
            {
                inlineData: {
                    mimeType: mimeType,
                    data: base64Data,
                },
            },
            { text: EXTRACTION_PROMPT },
        ]);

        const response = await result.response;
        const text = response.text();

        console.log("📥 MIN AI Response received (length: " + text.length + " chars)");

        // Clean the response
        let cleanedText = text.trim();
        if (cleanedText.startsWith("```json")) cleanedText = cleanedText.slice(7);
        if (cleanedText.startsWith("```")) cleanedText = cleanedText.slice(3);
        if (cleanedText.endsWith("```")) cleanedText = cleanedText.slice(0, -3);
        cleanedText = cleanedText.trim();

        // Parse JSON
        let parsedData;
        try {
            parsedData = JSON.parse(cleanedText);
        } catch {
            console.error("❌ Failed to parse MIN response:", text);
            return {
                success: false,
                error: "Failed to parse AI response. Please enter data manually.",
            };
        }

        // Validate with Zod
        const validationResult = MinExtractionSchema.safeParse(parsedData);

        if (!validationResult.success) {
            console.error("⚠️ MIN Zod validation failed:", validationResult.error);
            // Try to return partial data anyway (best effort)
            return {
                success: false,
                error: "Data validation failed. Some fields could not be parsed. Please enter data manually.",
            };
        }

        console.log(`✅ MIN data extracted: ${validationResult.data.min_number || 'Unknown'} with ${validationResult.data.line_items?.length || 0} items`);
        return { success: true, data: validationResult.data };

    } catch (error: unknown) {
        console.error("❌ MIN extraction error:", error);

        const err = error as { status?: number; message?: string };

        if (err.status === 404) return { success: false, error: "AI Model not found (404). Please contact support." };
        if (err.status === 429) return { success: false, error: "AI rate limit exceeded. Please wait a minute and try again." };
        if (err.status === 403) return { success: false, error: "API access forbidden. Check API key permissions." };

        return {
            success: false,
            error: "AI extraction failed: " + (err.message || "Unknown error. Please enter data manually."),
        };
    }
}
