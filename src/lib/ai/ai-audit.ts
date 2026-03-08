import { logAuditAction } from "@/lib/audit";
import { AIModelPurpose } from "./gemini-client";

export interface AIUsageLogInput {
    purpose: AIModelPurpose;
    projectId?: string;
    fileType: string;
    fileSizeBytes: number;
    durationMs: number;
    success: boolean;
    errorMessage?: string;
    cached?: boolean;
}

/**
 * Standardized wrapper for logging AI usage securely using the existing audit system.
 * This ensures all AI interactions are tracked for billing visibility, rate limit debugging, and security compliance.
 */
export async function logAIUsage(input: AIUsageLogInput) {
    try {
        await logAuditAction({
            action: input.success ? 'AI_EXTRACTION_SUCCESS' : 'AI_EXTRACTION_FAILURE',
            entityType: 'ai_extraction',
            entityId: input.projectId,
            changes: {
                purpose: input.purpose,
                file_type: input.fileType,
                file_size_bytes: input.fileSizeBytes,
                duration_ms: input.durationMs,
                cached: input.cached || false,
                error: input.errorMessage || null,
            }
        });
    } catch (error) {
        // We log locally but don't fail the parent request if auditing fails
        const { createLogger } = await import("@/lib/logger");
        const logger = createLogger('ai-audit');
        logger.error({ err: error }, "Failed to write AI usage audit log");
    }
}
