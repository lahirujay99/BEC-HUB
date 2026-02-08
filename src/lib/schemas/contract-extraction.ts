import { z } from "zod";

/**
 * Schema for validating AI-extracted contract data from NWSDB Award Letters
 */
export const ContractExtractionSchema = z.object({
    contract_no: z.string().optional(),
    name: z.string().optional(), // Project scope/description
    parent_scheme_name: z.string().optional(),
    client_division: z.string().optional(),
    approving_authority: z.string().optional(),
    location: z.string().optional(),
    award_date: z.string().optional(), // ISO date string YYYY-MM-DD
    duration_days: z.number().optional(),
    end_date_target: z.string().optional(), // ISO date string YYYY-MM-DD
    contract_value: z.number().optional(),
    has_vat: z.boolean().optional(),
    contingency_rate: z.number().optional(),
    variation_notes: z.string().optional(),
});

export type ContractExtraction = z.infer<typeof ContractExtractionSchema>;

/**
 * Response type for the extraction action
 */
export type ExtractionResponse =
    | { success: true; data: ContractExtraction }
    | { success: false; error: string };
