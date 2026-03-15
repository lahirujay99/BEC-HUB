import { z } from "zod";

export const VariationTypeEnum = z.enum(["EWO", "OMISSION", "SSR"]);
export const VariationStatusEnum = z.enum(["Draft", "Pending", "Approved", "Rejected", "Awaiting_CEO"]);

const VariationBaseSchema = z.object({
    id: z.string().uuid().optional(),
    project_id: z.string().uuid(),
    boq_node_id: z.string().uuid().nullable().optional(), // made nullable for SSR

    variation_type: VariationTypeEnum,
    reference_no: z.string().min(1, "Reference number is required"),
    description: z.string().min(1, "Description is required"),
    uom: z.string().nullable().optional(), // added for SSR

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
});

export const VariationSchema = VariationBaseSchema.superRefine((data, ctx) => {
    if (data.variation_type === "OMISSION" && (data.qty_delta ?? 0) >= 0) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: "Omission variations must have a negative quantity delta.",
            path: ["qty_delta"]
        });
    }

    if (data.variation_type === "SSR") {
        if (data.rate_override_lkr == null) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "SSR variations require an agreed rate.",
                path: ["rate_override_lkr"]
            });
        }
        if ((data.qty_delta ?? 0) <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "SSR variations require a positive quantity.",
                path: ["qty_delta"]
            });
        }
    } else {
        // EWO or OMISSION requires an existing target BOQ item
        if (!data.boq_node_id) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "EWO and OMISSION variations require a target BOQ item.",
                path: ["boq_node_id"]
            });
        }
    }
});

export type Variation = z.infer<typeof VariationSchema>;

export const CreateVariationSchema = VariationBaseSchema.omit({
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
