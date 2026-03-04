import { z } from "zod";

export const BOQRowSchema = z.object({
    cesmm3_code: z.string().optional().describe("The item code, typically following CESMM3 structure (e.g., E324, B01)"),
    description: z.string().describe("The full description of the work item or the section heading text"),
    uom: z.string().optional().describe("Unit of measure (e.g., m, m2, m3, nr, sum, t). Leave empty if it's a header"),
    qty: z.number().optional().describe("The billed quantity. Must be a number. Leave empty if it's a header"),
    rate: z.number().optional().describe("The unit rate. Must be a number. Leave empty if it's a header"),
    is_header: z.boolean().describe("Set to true if this row is a section heading, bill title, or class title. Set to false if it's a priced line item"),
    confidence_score: z.number().min(0).max(1).describe("Your confidence in the extraction accuracy for this row from 0.0 to 1.0"),
});

export const BOQExtractionResponseSchema = z.object({
    rows: z.array(BOQRowSchema).describe("Array of extracted BOQ rows from top to bottom as they appear on the page"),
});

export type BOQRow = z.infer<typeof BOQRowSchema>;
export type BOQExtractionResponse = z.infer<typeof BOQExtractionResponseSchema>;
