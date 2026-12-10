import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { researchOutlineRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { runResearchAndOutlinePipeline } from "@/lib/research/engine";
import type { PresentationConfigInput } from "@/types/presentation";

export const maxDuration = 120;

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();

    const rate = checkRateLimit(`${getClientIdentifier(request, user.id)}:research-outline`, 10, 60_000);
    if (!rate.allowed) {
      throw new AppError("Research rate limit reached. Please wait a minute.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const config = researchOutlineRequestSchema.parse(body) as PresentationConfigInput;

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (event: string, data: unknown) => {
          controller.enqueue(
            encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
          );
        };

        try {
          const result = await runResearchAndOutlinePipeline(
            config,
            (progress) => {
              sendEvent("progress", progress);
            },
            user.id
          );
          sendEvent("complete", result);
        } catch (err) {
          const code = err instanceof AppError ? err.code : "RESEARCH_FAILED";
          const message = err instanceof Error ? err.message : "Research pipeline failed.";
          sendEvent("error", { code, message });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
