import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { generatePresentationRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { generateFullDeckWithReport } from "@/lib/ai/slide-generator";
import type {
  GenerationMetadata,
  PresentationConfigInput,
  PresentationOutline,
  QualityReport,
  ResearchProgressEvent,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";

export const maxDuration = 120;

export async function GET(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim() || "";
    const typeFilter = searchParams.get("type")?.trim() || "";
    const sortBy = searchParams.get("sort") || "updated_at";

    let query = supabase
      .from("presentations")
      .select(
        `
        id,
        title,
        topic,
        presentation_type,
        slide_count,
        template_id,
        language,
        research_depth,
        customization,
        status,
        created_at,
        updated_at,
        slides (
          id,
          slide_number,
          slide_content_json,
          layout_type
        )
      `
      )
      .eq("user_id", user.id);

    if (search) {
      query = query.or(`title.ilike.%${search}%,topic.ilike.%${search}%`);
    }
    if (typeFilter && typeFilter !== "All") {
      query = query.eq("presentation_type", typeFilter);
    }

    if (sortBy === "title") {
      query = query.order("title", { ascending: true });
    } else if (sortBy === "created_at") {
      query = query.order("created_at", { ascending: false });
    } else if (sortBy === "slide_count") {
      query = query.order("slide_count", { ascending: false });
    } else {
      query = query.order("updated_at", { ascending: false });
    }

    const { data, error } = await query;
    if (error) {
      throw new AppError(`Failed to fetch presentations: ${error.message}`, 500, "DB_QUERY_ERROR");
    }

    return NextResponse.json({ presentations: data || [] });
  } catch (error) {
    return toErrorResponse(error);
  }
}

async function persistGeneratedPresentation(params: {
  supabase: Awaited<ReturnType<typeof requireAuthenticatedUser>>["supabase"];
  userId: string;
  config: PresentationConfigInput;
  outline: PresentationOutline;
  sources: ResearchSource[];
  slides: SlideContent[];
  qualityReport: QualityReport;
  metadata: GenerationMetadata;
}) {
  const { supabase, userId, config, outline, sources, slides, qualityReport, metadata } = params;

  const basePayload = {
    user_id: userId,
    title: outline.title,
    topic: config.topic,
    description: config.description || null,
    presentation_type: config.presentationType,
    slide_count: slides.length,
    template_id: config.templateId,
    language: config.customization.language,
    research_depth: config.researchDepth,
    customization: config.customization,
    outline_json: outline,
    status: "ready",
  };

  // Try inserting with upgraded metadata columns first; fallback cleanly if migration 0003 is pending
  let presRes = await supabase
    .from("presentations")
    .insert({
      ...basePayload,
      topic_analysis_json: outline.topicAnalysis || null,
      storyline_json: outline.storyline || null,
      quality_report_json: qualityReport,
      generation_metadata_json: metadata,
    })
    .select()
    .single();

  if (presRes.error && /column|schema cache/i.test(presRes.error.message)) {
    presRes = await supabase.from("presentations").insert(basePayload).select().single();
  }

  const presentation = presRes.data;
  if (presRes.error || !presentation) {
    throw new AppError(
      `Failed to save presentation: ${presRes.error?.message || "Unknown database error"}`,
      500,
      "DB_INSERT_ERROR"
    );
  }

  const slideRows = slides.map((s) => ({
    presentation_id: presentation.id,
    slide_number: s.slideNumber,
    slide_content_json: s,
    layout_type: s.layoutType,
    speaker_notes: s.speakerNotes || "",
  }));

  const { error: slidesError } = await supabase.from("slides").insert(slideRows);
  if (slidesError) {
    throw new AppError(`Failed to save slides: ${slidesError.message}`, 500, "DB_INSERT_ERROR");
  }

  if (sources.length > 0) {
    const sourceRows = sources.map((src) => ({
      presentation_id: presentation.id,
      source_key: src.sourceKey,
      source_url: src.sourceUrl,
      source_title: src.sourceTitle,
      publisher: src.publisher,
      authority_tier: src.authorityTier,
      credibility_score: src.credibilityScore,
      publication_date: src.publicationDate,
      access_date: src.accessDate,
      relevant_information: src.relevantInformation,
      verified_claims: src.verifiedClaims || [],
    }));

    const { error: srcError } = await supabase.from("research_sources").insert(sourceRows);
    if (srcError) {
      console.warn("[SlideForge] Non-fatal research_sources insert warning:", srcError.message);
    }
  }

  // Archive generated diagrams/charts/images into visual_assets (non-fatal)
  try {
    const assetRows: Record<string, unknown>[] = [];
    for (const sl of slides) {
      if (sl.diagramSpec) {
        assetRows.push({
          user_id: userId,
          presentation_id: presentation.id,
          asset_type: "diagram",
          title: sl.diagramSpec.title || sl.title,
          engine: sl.diagramSpec.engine,
          spec_json: sl.diagramSpec,
          preview_svg: sl.diagramSpec.svg || null,
        });
      }
      if (sl.chartSpec) {
        assetRows.push({
          user_id: userId,
          presentation_id: presentation.id,
          asset_type: "chart",
          title: sl.chartSpec.title || sl.title,
          engine: "recharts",
          spec_json: sl.chartSpec,
        });
      }
      if (sl.imageSuggestion?.imageUrl || sl.imageSuggestion?.svgMarkup) {
        assetRows.push({
          user_id: userId,
          presentation_id: presentation.id,
          asset_type: sl.imageSuggestion.svgMarkup ? "svg_illustration" : "image",
          title: sl.imageSuggestion.caption || sl.title,
          engine: sl.imageSuggestion.provider || "unsplash",
          spec_json: sl.imageSuggestion,
          preview_svg: sl.imageSuggestion.svgMarkup || null,
          image_url: sl.imageSuggestion.imageUrl || null,
        });
      }
    }
    if (assetRows.length > 0) {
      await supabase.from("visual_assets").insert(assetRows);
    }
  } catch {
    // Non-fatal if visual_assets table is not yet migrated
  }

  return presentation;
}

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();

    const rate = checkRateLimit(`${getClientIdentifier(request, user.id)}:generate-deck`, 10, 60_000);
    if (!rate.allowed) {
      throw new AppError("Generation rate limit reached. Please wait a minute.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const parsed = generatePresentationRequestSchema.parse(body);

    const wantsStream =
      new URL(request.url).searchParams.get("stream") === "true" ||
      request.headers.get("accept")?.includes("text/event-stream");

    if (wantsStream) {
      const encoder = new TextEncoder();
      const stream = new ReadableStream({
        async start(controller) {
          const sendEvent = (event: string, data: unknown) => {
            controller.enqueue(
              encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`)
            );
          };

          try {
            const result = await generateFullDeckWithReport({
              config: parsed.config as PresentationConfigInput,
              outline: parsed.outline as PresentationOutline,
              sources: parsed.sources as ResearchSource[],
              userId: user.id,
              onProgress: (ev: ResearchProgressEvent) => {
                sendEvent("progress", ev);
              },
            });

            sendEvent("progress", {
              stage: "preparing_downloads",
              stepNumber: "09",
              label: "Preparing PowerPoint and PDF",
              detail: "Saving verified deck, diagrams, and quality report to your workspace.",
              status: "active",
              slidesCompleted: result.slides.length,
              totalSlides: result.slides.length,
              diagramsGenerated: result.metadata.diagramsGenerated,
              qualityScore: result.qualityReport.overallScore,
            });

            const presentation = await persistGeneratedPresentation({
              supabase,
              userId: user.id,
              config: parsed.config as PresentationConfigInput,
              outline: parsed.outline as PresentationOutline,
              sources: parsed.sources as ResearchSource[],
              slides: result.slides,
              qualityReport: result.qualityReport,
              metadata: result.metadata,
            });

            sendEvent("progress", {
              stage: "preparing_downloads",
              stepNumber: "09",
              label: "Preparing PowerPoint and PDF",
              detail: "Presentation ready for editing, PowerPoint (.pptx), and vector PDF export.",
              status: "completed",
              slidesCompleted: result.slides.length,
              totalSlides: result.slides.length,
              diagramsGenerated: result.metadata.diagramsGenerated,
              qualityScore: result.qualityReport.overallScore,
            });

            sendEvent("complete", {
              id: presentation.id,
              presentation,
              slides: result.slides,
              qualityReport: result.qualityReport,
              metadata: result.metadata,
            });
          } catch (err) {
            const code = err instanceof AppError ? err.code : "GENERATION_FAILED";
            const message = err instanceof Error ? err.message : "Deck generation failed.";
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
    }

    const result = await generateFullDeckWithReport({
      config: parsed.config as PresentationConfigInput,
      outline: parsed.outline as PresentationOutline,
      sources: parsed.sources as ResearchSource[],
      userId: user.id,
    });

    const presentation = await persistGeneratedPresentation({
      supabase,
      userId: user.id,
      config: parsed.config as PresentationConfigInput,
      outline: parsed.outline as PresentationOutline,
      sources: parsed.sources as ResearchSource[],
      slides: result.slides,
      qualityReport: result.qualityReport,
      metadata: result.metadata,
    });

    return NextResponse.json(
      {
        id: presentation.id,
        presentation,
        slides: result.slides,
        qualityReport: result.qualityReport,
        metadata: result.metadata,
      },
      { status: 201 }
    );
  } catch (error) {
    return toErrorResponse(error);
  }
}
