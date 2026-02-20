import { z } from "zod";

/**
 * Schema for a single line item extracted from a Material Issue Note
 */
const MinLineItemSchema = z.object({
    sl_no: z.number(),
    item_code: z.string().optional(),
    description: z.string(),
    unit: z.string(),
    quantity: z.number(),
    unit_rate: z.number().optional(),
    total_value: z.number().optional(),
    ac_code: z.string().optional(),
});

/**
 * Schema for validating AI-extracted data from NWSDB Material Issue Notes
 */
export const MinExtractionSchema = z.object({
    min_number: z.string().optional(),
    store_name: z.string().optional(),
    requesting_site: z.string().optional(),
    cost_code: z.string().optional(),
    issue_date: z.string().optional(),
    mr_ref: z.string().optional(),
    mr_date: z.string().optional(),
    cost_centre_no: z.string().optional(),
    vehicle_no: z.string().optional(),
    name_of_person: z.string().optional(),
    purpose: z.string().optional(),
    generated_by: z.string().optional(),
    approved_by: z.string().optional(),
    grand_total: z.number().optional(),
    line_items: z.array(MinLineItemSchema).optional(),
});

export type MinExtraction = z.infer<typeof MinExtractionSchema>;
export type MinLineItemExtraction = z.infer<typeof MinLineItemSchema>;

/**
 * Response type for the MIN extraction action
 */
export type MinExtractionResponse =
    | { success: true; data: MinExtraction }
    | { success: false; error: string };
