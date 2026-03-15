import { z } from "zod";

export const IpcStatusEnum = z.enum(["Draft", "Submitted", "Certified", "Paid", "Awaiting_CEO"]);

export const CreateIpcSchema = z.object({
    project_id: z.string().uuid(),
    ipc_number: z.number().int().positive(),
    period_start: z.string(), // ISO date
    period_end: z.string(), // ISO date
    idempotency_key: z.string().uuid().optional() // Make it optional for fallback if needed
}).refine((data) => {
    return new Date(data.period_end) >= new Date(data.period_start);
}, {
    message: "Period end date must be after start date",
    path: ["period_end"]
});

export type CreateIpcInput = z.infer<typeof CreateIpcSchema>;

export const UpdateIpcLineItemSchema = z.object({
    claimed_qty: z.number().min(0, "Claimed quantity cannot be negative"),
    claimed_amount: z.number().min(0, "Claimed amount cannot be negative").optional()
});

export type UpdateIpcLineItemInput = z.infer<typeof UpdateIpcLineItemSchema>;

export const CertifyIpcLineItemSchema = z.object({
    certified_qty: z.number().min(0, "Certified quantity cannot be negative"),
    certified_amount: z.number().min(0, "Certified amount cannot be negative").optional()
});

export type CertifyIpcLineItemInput = z.infer<typeof CertifyIpcLineItemSchema>;

export const UpdateIpcStatusSchema = z.object({
    status: IpcStatusEnum
});

export type UpdateIpcStatusInput = z.infer<typeof UpdateIpcStatusSchema>;

export const UpdateIpcFinancialsSchema = z.object({
    advance_recovery_amount: z.number().min(0, "Amount cannot be negative"),
    retention_held_amount: z.number().min(0, "Amount cannot be negative"),
    other_deductions_amount: z.number().min(0, "Amount cannot be negative")
});

export type UpdateIpcFinancialsInput = z.infer<typeof UpdateIpcFinancialsSchema>;

export const UpdateProjectFinancialSettingsSchema = z.object({
    vat_rate: z.number().min(0).max(100, "VAT rate must be between 0 and 100").optional(),
    retention_rate_per_ipc: z.number().min(0).max(100, "Retention rate must be between 0 and 100").optional(),
    retention_ceiling_pct: z.number().min(0).max(100, "Retention ceiling must be between 0 and 100").optional()
});

export type UpdateProjectFinancialSettingsInput = z.infer<typeof UpdateProjectFinancialSettingsSchema>;
