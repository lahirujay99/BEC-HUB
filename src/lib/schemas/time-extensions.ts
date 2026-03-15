import { z } from "zod";

export const ReasonCategoryEnum = z.enum([
  "weather",
  "force_majeure",
  "employer_delay",
  "variation_impact",
  "authority_delay",
  "material_shortage",
  "other",
]);

export const EotStatusEnum = z.enum([
  "draft",
  "submitted",
  "under_review",
  "approved",
  "rejected",
  "withdrawn",
  "awaiting_ceo"
]);

export const CreateTimeExtensionSchema = z.object({
  reason_category: ReasonCategoryEnum,
  description: z.string().min(10, "Description must be at least 10 characters"),
  clause_reference: z.string().optional(),
  reference_no: z.string().optional(),
  delay_event_date: z.string().optional(),
  notice_date: z.string().optional(),
  effective_from: z.string().optional(),
  requested_days: z.number().int().positive("Must request at least 1 day"),
  is_excusable: z.boolean().default(true),
  is_compensable: z.boolean().default(false),
  evidence_url: z.string().optional(),
});

export type CreateTimeExtensionInput = z.infer<typeof CreateTimeExtensionSchema>;

export const ApproveTimeExtensionSchema = z.object({
  approved_days: z.number().int().min(0, "Approved days cannot be negative"),
});

export type ApproveTimeExtensionInput = z.infer<typeof ApproveTimeExtensionSchema>;

export const RejectTimeExtensionSchema = z.object({
  rejection_reason: z.string().min(5, "Rejection reason is required"),
});

export type RejectTimeExtensionInput = z.infer<typeof RejectTimeExtensionSchema>;
