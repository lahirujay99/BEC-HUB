import { NextRequest, NextResponse } from "next/server";
import { AI_PROGRESS_STAGES, AIProgressStage } from "@/lib/ai/ai-progress";
import { requireAuth } from "@/lib/auth-check";

/**
 * SSE Endpoint for tracking AI Extraction Progress.
 * Clients connect to this expecting text/event-stream.
 */
export async function GET(req: NextRequest) {
    // 1. Enforce Authentication
    try {
        await requireAuth();
    } catch (authError: any) {
        return new NextResponse("Unauthorized", { status: 401 });
    }

    const searchParams = req.nextUrl.searchParams;
    const jobId = searchParams.get("jobId");

    if (!jobId) {
        return new NextResponse("Missing jobId", { status: 400 });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
        async start(controller) {
            // Helper to send SSE events
            const sendEvent = (stage: AIProgressStage) => {
                const eventData = JSON.stringify(AI_PROGRESS_STAGES[stage]);
                controller.enqueue(encoder.encode(`data: ${eventData}\n\n`));
            };

            // In a real multi-server enterprise setup, you would use Redis Pub/Sub here.
            // For now we simulate smooth progress since the actual Gemini API call blocks.
            // When streaming is fully integrated, the AI SDK chunk yields would trigger these. 

            sendEvent('INITIALIZING');
            await new Promise(r => setTimeout(r, 1500));

            sendEvent('ANALYZING_DOCUMENT');
            await new Promise(r => setTimeout(r, 4000));

            sendEvent('EXTRACTING_DATA');
            // We simulate the long wait. The client will be disconnected and stop fetching
            // when the actual POST request returns the final result.

            // controller.close() happens when the client aborts
        }
    });

    return new NextResponse(stream, {
        headers: {
            "Content-Type": "text/event-stream",
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
        },
    });
}
