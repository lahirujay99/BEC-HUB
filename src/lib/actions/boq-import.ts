"use server"

import { extractBOQPageAction, ExtractionResult } from "./boq-extraction";
import { BOQExtractionResponse } from "@/lib/schemas/boq-extraction";

export type BatchExtractionResult = {
    success: boolean;
    data: BOQExtractionResponse;
    errors: { pageIndex: number; error: string }[];
};

/**
 * Orchestrates the extraction of multiple BOQ pages (images).
 * Processes pages sequentially to avoid hitting Gemini rate limits (Flash-Lite is 15 RPM free).
 */
export async function extractMultipleBOQPagesAction(
    pages: { base64Image: string; mimeType: string }[]
): Promise<BatchExtractionResult> {

    const allRows: BOQExtractionResponse["rows"] = [];
    const errors: { pageIndex: number; error: string }[] = [];

    // Determine concurrency or sequential based on free tier. 
    // Free tier allows 15 requests per minute, meaning 1 request every 4 seconds.
    // We will process sequentially with a small delay to be safe.

    for (let i = 0; i < pages.length; i++) {
        const page = pages[i];

        try {
            const result = await extractBOQPageAction(page.base64Image, page.mimeType);

            if (result.success && result.data) {
                // Append rows from this page
                allRows.push(...result.data.rows);
            } else {
                errors.push({
                    pageIndex: i,
                    error: result.error || "Unknown extraction error"
                });
            }

            // If there are more pages, sleep for 4 seconds to respect the 15 RPM limit
            if (i < pages.length - 1) {
                await new Promise(resolve => setTimeout(resolve, 4000));
            }

        } catch (err: any) {
            errors.push({
                pageIndex: i,
                error: err.message || "Failed to process page"
            });
        }
    }

    return {
        success: errors.length === 0,
        data: { rows: allRows },
        errors
    };
}
