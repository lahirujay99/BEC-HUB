import { z } from "zod";

export const BOQRowSchema = z.object({
    cesmm3_code: z.string().optional().describe("The item code, typically following CESMM3 structure (e.g., E324, B01)"),
    description: z.string().min(1, "Description is required").describe("The full description of the work item or the section heading text"),
    uom: z.string().optional().describe("Unit of measure (e.g., m, m2, m3, nr, sum, t). Leave empty if it's a header"),
    qty: z.number().nullable().optional().describe("The billed quantity. Must be a number. Leave empty if it's a header or provisional sum"),
    rate: z.number().nullable().optional().describe("The unit rate. Must be a number. Leave empty if it's a header"),
    amount: z.number().nullable().optional().describe("Lump sum amount. Only extract if UOM is sum/p.sum or it's clearly a provisional sum."),
    is_header: z.boolean().describe("Set to true if this row is a section heading, bill title, or class title. Set to false if it's a priced line item"),
    is_provisional: z.boolean().default(false).describe("Set to true if this row represents a provisional sum (e.g. UOM is sum or p.sum)"),
    depth_hint: z.number().int().min(0).max(5).optional().describe("Hint for nesting depth. 0=Top-level Bill, 1=Class, 2=Sub-section, 3=Item group, 4=Leaf item"),
    confidence_score: z.number().min(0).max(1).describe("Your confidence in the extraction accuracy for this row from 0.0 to 1.0"),
}).refine(
    (data) => {
        if (data.is_header) {
            // Headers should generally not have qty, rate, or amount
            return (data.qty == null) && (data.rate == null) && (data.amount == null);
        }
        return true;
    },
    { message: "Header rows cannot have quantity, rate, or amount", path: ["is_header"] }
).refine(
    (data) => {
        if (!data.is_header && data.is_provisional) {
            // Provisional sums should ideally have an amount
            return data.amount != null && data.amount > 0;
        }
        return true;
    },
    { message: "Provisional sum rows should have an extracted amount", path: ["amount"] }
);

export const BOQExtractionResponseSchema = z.object({
    rows: z.array(BOQRowSchema).describe("Array of extracted BOQ rows from top to bottom as they appear on the page"),
});

export type BOQRow = z.infer<typeof BOQRowSchema>;
export type BOQExtractionResponse = z.infer<typeof BOQExtractionResponseSchema>;

export interface BOQValidationIssue {
    field: keyof BOQRow;
    message: string;
}
