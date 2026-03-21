// In-memory rate limiting utility for simple abuse prevention.
// Note: This works best in a long-running Node.js process. In Vercel Edge/Serverless,
// memory does not persist across cold starts or across multiple isolated function instances.
// For robust distributed rate-limiting, switch to @upstash/ratelimit.

const rateLimitCache = new Map<string, { count: number; expiresAt: number }>();

/**
 * Basic rate limiter.
 * @param identifier A unique identifier (e.g., IP address or user ID).
 * @param limit Max number of requests allowed within the window.
 * @param windowMs Time window in milliseconds.
 * @returns An object indicating if the request is success and how many remaining.
 */
export function rateLimit(identifier: string, limit: number, windowMs: number) {
    const now = Date.now();
    const record = rateLimitCache.get(identifier);

    // Clean up expired records sporadically to prevent memory leaks in long-running processes
    if (Math.random() < 0.05) {
        for (const [key, val] of rateLimitCache.entries()) {
            if (val.expiresAt < now) {
                rateLimitCache.delete(key);
            }
        }
    }

    if (!record || record.expiresAt < now) {
        // First request or window expired
        rateLimitCache.set(identifier, { count: 1, expiresAt: now + windowMs });
        return { success: true, remaining: limit - 1 };
    }

    if (record.count >= limit) {
        // Rate limit exceeded
        return { success: false, remaining: 0 };
    }

    // Increment count
    record.count += 1;
    rateLimitCache.set(identifier, record);
    return { success: true, remaining: limit - record.count };
}
