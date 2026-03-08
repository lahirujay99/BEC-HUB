import { createLogger } from "@/lib/logger";

const logger = createLogger('retry');

export interface RetryOptions {
    maxAttempts?: number;
    baseDelayMs?: number;
    maxDelayMs?: number;
    jitter?: boolean;
    retryableStatuses?: number[];
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
    maxAttempts: 3,
    baseDelayMs: 1000,
    maxDelayMs: 15000,
    jitter: true,
    retryableStatuses: [429, 500, 502, 503, 504]
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function withRetry<T>(
    operation: () => Promise<T>,
    options: RetryOptions = {}
): Promise<T> {
    const config = { ...DEFAULT_OPTIONS, ...options };
    let attempt = 1;

    while (attempt <= config.maxAttempts) {
        try {
            return await operation();
        } catch (error: any) {
            const status = error?.status || error?.response?.status;

            // Check if error is retryable and we have attempts left
            const isRetryable = !status || config.retryableStatuses.includes(status);
            if (!isRetryable || attempt >= config.maxAttempts) {
                throw error;
            }

            // Calculate delay: baseDelay * 2^(attempt-1)
            let delay = Math.min(
                config.baseDelayMs * Math.pow(2, attempt - 1),
                config.maxDelayMs
            );

            // Add +/- 25% jitter if enabled to prevent thundering herd
            if (config.jitter) {
                const jitterMs = delay * 0.25;
                delay = delay + (Math.random() * (jitterMs * 2) - jitterMs);
            }

            logger.warn({ attempt, maxAttempts: config.maxAttempts, delay }, `[Retry] Attempt ${attempt}/${config.maxAttempts} failed. Retrying in ${Math.round(delay)}ms...`);
            await wait(delay);
            attempt++;
        }
    }

    throw new Error("Retry failed after max attempts"); // Should never hit this due to loop condition
}
