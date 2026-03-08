import { createAdminClient } from "@/utils/supabase/admin";
import crypto from "crypto";
import { AIModelPurpose, getGeminiModel } from "./gemini-client";
import { createLogger } from "@/lib/logger";

const logger = createLogger('ai-cache');

/**
 * Computes a deterministic SHA-256 hash for exact-match caching.
 * The hash includes the file content, the prompt used, and the model name,
 * ensuring that if ANY of these change, the cache is naturally invalidated.
 */
export function computeContentHash(content: string, prompt: string, modelName: string): string {
    const hashData = `${content}|${prompt}|${modelName}`;
    return crypto.createHash("sha256").update(hashData).digest("hex");
}

export interface CachedAIResult {
    result: any;
    content_hash: string;
}

/**
 * Looks for a cached, unexpired AI extraction result for the given hash.
 */
export async function getCachedResult(hash: string): Promise<any | null> {
    const supabase = createAdminClient();

    // We only want non-expired rows
    const { data, error } = await supabase
        .from('ai_extraction_cache')
        .select('result')
        .eq('content_hash', hash)
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

    if (error) {
        logger.error({ err: error, hash }, "Cache Read Error");
        return null;
    }

    if (data) {
        logger.debug({ hash }, "🟢 Cache HIT");
        return data.result;
    }

    logger.debug({ hash }, "🟡 Cache MISS");
    return null;
}

/**
 * Saves a successful AI extraction result into the cache.
 */
export async function setCachedResult(
    hash: string,
    purpose: AIModelPurpose,
    result: any,
    fileSize: number
): Promise<void> {
    const supabase = createAdminClient();

    // Re-resolve the model name so the cache tracks exactly what generated it
    // In gemini-client, the logic gets it from env vars.
    const modelInstance = getGeminiModel(purpose);
    const modelName = modelInstance.model;

    // 7 day TTL matches implementation plan
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    const { error } = await supabase
        .from('ai_extraction_cache')
        .upsert({
            content_hash: hash,
            purpose: purpose,
            result: result,
            model_name: modelName,
            file_size_bytes: fileSize,
            expires_at: expiresAt.toISOString()
        }, { onConflict: 'content_hash' });

    if (error) {
        logger.error({ err: error, hash }, "Cache Write Error");
    } else {
        logger.debug({ hash }, "💾 Cache SAVED");
    }
}
