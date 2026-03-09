import { GoogleGenerativeAI, GenerationConfig, GenerativeModel, GenerateContentRequest } from "@google/generative-ai";
import { withRetry } from "@/lib/ai/retry";
import { createLogger } from "@/lib/logger";

const logger = createLogger('gemini-client');

export type AIModelPurpose = "boq" | "contract" | "min";

/**
 * Maps a specific extraction purpose to the correct environment variable model.
 * Falls back to "gemini-3.1-flash-lite-preview" if the env var is not set.
 */
function getModelNameForPurpose(purpose: AIModelPurpose): string {
    switch (purpose) {
        case "boq":
            return process.env.GEMINI_MODEL_BOQ || "gemini-3.1-flash-lite-preview";
        case "contract":
            return process.env.GEMINI_MODEL_CONTRACT || "gemini-3.1-flash-lite-preview";
        case "min":
            return process.env.GEMINI_MODEL_MIN || "gemini-3.1-flash-lite-preview";
        default:
            return "gemini-3.1-flash-lite-preview";
    }
}

/**
 * Returns an initialized GoogleGenerativeAI model configured for the specific purpose.
 * Throws an error if the API key is missing.
 */
export function getGeminiModel(purpose: AIModelPurpose, generationConfig?: GenerationConfig) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
        logger.error({ error: 'Config Error' }, "❌ Config Error: GEMINI_API_KEY is missing in environment variables.");
        throw new Error("Server Configuration Error: AI service is currently unavailable.");
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const modelName = getModelNameForPurpose(purpose);

    return genAI.getGenerativeModel({
        model: modelName,
        generationConfig: generationConfig || { responseMimeType: "application/json" }
    });
}

/**
 * Standard utility to clean up JSON responses from the Gemini API.
 * Safely removes markdown code block wrapping.
 */
export function cleanAIJsonResponse(rawText: string): string {
    let cleanedText = rawText.trim();
    if (cleanedText.startsWith("```json")) {
        cleanedText = cleanedText.slice(7);
    }
    if (cleanedText.startsWith("```")) {
        cleanedText = cleanedText.slice(3);
    }
    if (cleanedText.endsWith("```")) {
        cleanedText = cleanedText.slice(0, -3);
    }
    return cleanedText.trim();
}

/**
 * Standardizes AI errors into user-friendly messages without exposing model names.
 */
export function createAIError(error: unknown): string {
    const err = error as { status?: number; message?: string };

    if (err.status === 404) {
        return "AI service is temporarily unavailable. Please contact support.";
    }
    if (err.status === 429) {
        return "System is currently busy due to high demand. Please try again in a few minutes.";
    }
    if (err.status === 403) {
        return "System configuration error. Please contact support.";
    }

    return "AI extraction failed: " + (err.message || "Unknown error. Please enter data manually.");
}

// --- Circuit Breaker State (In-Memory) ---
// Note: In serverless this resets per-instance, but still protects against rapid fire
let consecutiveFailures = 0;
let circuitState: "CLOSED" | "OPEN" | "HALF-OPEN" = "CLOSED";
let lastFailureTime = 0;

const CB_THRESHOLD = 5;
const CB_RESET_TIMEOUT_MS = 60000; // 1 minute

/**
 * Executes a Gemini model generation call wrapped in a Circuit Breaker AND Exponential Backoff.
 * - Circuit Breaker prevents calling the API when it's known to be down.
 * - Exponential Backoff retries transient errors (like 429 Rate Limits).
 */
export async function generateContentWithResilience(
    model: GenerativeModel,
    request: GenerateContentRequest | string | Array<string | any>
) {
    // 1. Check Circuit Breaker State
    if (circuitState === "OPEN") {
        const timeSinceFailure = Date.now() - lastFailureTime;
        if (timeSinceFailure > CB_RESET_TIMEOUT_MS) {
            // Transition to HALF-OPEN to test the waters
            circuitState = "HALF-OPEN";
            logger.info({ circuitState }, "🔄 AI Circuit Breaker is HALF-OPEN. Testing next request...");
        } else {
            logger.warn({ circuitState }, "🚫 AI Circuit Breaker is OPEN. Request rejected instantly.");
            throw { status: 503, message: "AI service temporarily unavailable (Circuit Breaker OPEN)" };
        }
    }

    try {
        // 2. Execute with Retry
        const result = await withRetry(
            () => model.generateContent(request),
            { maxAttempts: 3, baseDelayMs: 1000 }
        );

        // 3. On success, reset Circuit Breaker
        if (circuitState === "HALF-OPEN" || consecutiveFailures > 0) {
            logger.info({ previousState: circuitState }, "✅ AI service recovered. Circuit Breaker CLOSED.");
            consecutiveFailures = 0;
            circuitState = "CLOSED";
        }

        return result;

    } catch (error) {
        // 4. On failure, update Circuit Breaker
        consecutiveFailures++;
        lastFailureTime = Date.now();

        console.error(`❌ AI request failed (Failure ${consecutiveFailures}/${CB_THRESHOLD}):`, error);

        if (consecutiveFailures >= CB_THRESHOLD && circuitState === "CLOSED") {
            circuitState = "OPEN";
            logger.error({ err: error, circuitState }, "🔥 AI Circuit Breaker Tripped! Changing state to OPEN.");
        }

        throw error; // Re-throw for downstream handling
    }
}
