import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { aiSlideEditRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { aiEditSingleSlide } from "@/lib/ai/slide-generator";

export async function POST(request: Request) {
  try {
    const { user } = await requireAuthenticatedUser();
    const rate = checkRateLimit(`${getClientIdentifier(request, user.id)}:ai-edit`, 25, 60_000);
    if (!rate.allowed) {
      throw new AppError("AI editing rate limit reached. Please wait a moment.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const parsed = aiSlideEditRequestSchema.parse(body);

    const updatedSlide = await aiEditSingleSlide({
      action: parsed.action,
      targetLayout: parsed.targetLayout,
      targetDiagramType: parsed.targetDiagramType,
      targetDiagramEngine: parsed.targetDiagramEngine,
      templateId: parsed.templateId,
      slide: parsed.slide,
      topic: parsed.topic,
      sources: parsed.sources,
      language: parsed.language,
      userId: user.id,
    });

    return NextResponse.json({ slide: updatedSlide });
  } catch (error) {
    return toErrorResponse(error);
  }
}
