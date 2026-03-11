import { z } from "zod";

export const VariationTypeEnum = z.enum(["EWO", "OMISSION", "SSR"]);
export const VariationStatusEnum = z.enum(["Draft", "Pending", "Approved", "Rejected"]);

export const VariationSchema = z.object({
    id: z.string().uuid().optional(),
    project_id: z.string().uuid(),
    boq_node_id: z.string().uuid(),

    variation_type: VariationTypeEnum,
    reference_no: z.string().min(1, "Reference number is required"),
    description: z.string().min(1, "Description is required"),

    qty_delta: z.number().nullable().optional(),
    rate_override_lkr: z.number().nullable().optional(),
    amount_override_lkr: z.number().nullable().optional(),

    status: VariationStatusEnum.default("Draft"),

    created_by: z.string().uuid().optional(),
    approved_by: z.string().uuid().nullable().optional(),
    approved_at: z.string().nullable().optional(),
    rejection_reason: z.string().nullable().optional(),

    created_at: z.string().optional(),
    updated_at: z.string().optional()
}).refine((data) => {
    if (data.variation_type === "OMISSION" && (data.qty_delta ?? 0) >= 0) {
        return false;
    }
    return true;
}, {
    message: "Omission variations must have a negative quantity delta.",
    path: ["qty_delta"]
}).refine((data) => {
    if (data.variation_type === "SSR" && (data.rate_override_lkr === null || data.rate_override_lkr === undefined)) {
        return false;
    }
    return true;
}, {
    message: "SSR variations require a new rate override.",
    path: ["rate_override_lkr"]
});

export type Variation = z.infer<typeof VariationSchema>;

export const CreateVariationSchema = VariationSchema.omit({
    id: true,
    created_by: true,
    approved_by: true,
    approved_at: true,
    created_at: true,
    updated_at: true,
    status: true,
    rejection_reason: true
});

export type CreateVariationInput = z.infer<typeof CreateVariationSchema>;

export const UpdateVariationStatusSchema = z.object({
    status: VariationStatusEnum,
    rejection_reason: z.string().optional()
});

export type UpdateVariationStatusInput = z.infer<typeof UpdateVariationStatusSchema>;
