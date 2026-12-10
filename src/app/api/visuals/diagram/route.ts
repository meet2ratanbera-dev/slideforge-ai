import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { buildDiagramSpec } from "@/lib/visuals/diagram-engine";
import { resolveSlideColors } from "@/lib/slides/templates";

const rebuildDiagramSchema = z.object({
  diagramType: z.enum([
    "flowchart",
    "process",
    "architecture",
    "mind_map",
    "concept_map",
    "timeline",
    "comparison",
    "hierarchy",
    "network",
    "decision_tree",
    "cycle",
    "infographic",
    "technical_illustration",
  ]),
  engine: z.enum(["mermaid", "excalidraw", "d2", "svg"]).optional(),
  title: z.string().min(1).max(200),
  caption: z.string().max(300).optional(),
  direction: z.enum(["LR", "TB"]).optional(),
  templateId: z.string().optional(),
  primaryColor: z.string().optional(),
  secondaryColor: z.string().optional(),
  nodes: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      sublabel: z.string().optional(),
      shape: z.enum(["rect", "rounded", "pill", "diamond", "circle", "database"]).optional(),
      color: z.string().optional(),
    })
  ),
  edges: z.array(
    z.object({
      from: z.string(),
      to: z.string(),
      label: z.string().optional(),
      style: z.enum(["solid", "dashed", "bidirectional"]).optional(),
    })
  ),
});

export async function GET() {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { data, error } = await supabase
      .from("visual_assets")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      // Gracefully return empty if table hasn't been migrated yet
      return NextResponse.json({ assets: [] });
    }
    return NextResponse.json({ assets: data || [] });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAuthenticatedUser();
    const body = await request.json();
    const parsed = rebuildDiagramSchema.parse(body);
    const colors = resolveSlideColors(parsed.templateId || "swiss-editorial", {
      primaryColor: parsed.primaryColor,
      secondaryColor: parsed.secondaryColor,
    });

    const spec = buildDiagramSpec({
      diagramType: parsed.diagramType,
      engine: parsed.engine,
      title: parsed.title,
      caption: parsed.caption,
      direction: parsed.direction,
      nodes: parsed.nodes,
      edges: parsed.edges,
      themeColors: {
        primary: parsed.primaryColor || colors.primary,
        secondary: parsed.secondaryColor || colors.secondary,
        background: colors.background,
        surface: colors.surface,
        text: colors.textPrimary,
        muted: colors.textSecondary,
        border: colors.border,
      },
    });

    return NextResponse.json({ diagramSpec: spec });
  } catch (error) {
    if (error instanceof AppError) return toErrorResponse(error);
    return toErrorResponse(error);
  }
}
