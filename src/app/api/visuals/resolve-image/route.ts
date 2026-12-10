import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { toErrorResponse } from "@/lib/security/errors";
import { resolveSlideVisualAsset } from "@/lib/visuals/image-engine";
import { resolveSlideColors } from "@/lib/slides/templates";

const resolveImageSchema = z.object({
  query: z.string().min(2).max(200),
  title: z.string().min(1).max(200),
  caption: z.string().max(300).optional(),
  isTechnical: z.boolean().optional(),
  templateId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    await requireAuthenticatedUser();
    const body = await request.json();
    const parsed = resolveImageSchema.parse(body);
    const colors = resolveSlideColors(parsed.templateId || "swiss-editorial");

    const asset = await resolveSlideVisualAsset({
      query: parsed.query,
      title: parsed.title,
      caption: parsed.caption,
      isTechnical: parsed.isTechnical,
      primaryColor: colors.primary,
      secondaryColor: colors.secondary,
      surfaceColor: colors.surface,
      textColor: colors.textPrimary,
    });

    return NextResponse.json({ asset });
  } catch (error) {
    return toErrorResponse(error);
  }
}
