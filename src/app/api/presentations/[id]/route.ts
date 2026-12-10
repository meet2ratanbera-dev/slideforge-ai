import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import type { SlideContent } from "@/types/presentation";

const patchPresentationSchema = z.object({
  title: z.string().min(1).max(240).optional(),
  templateId: z.string().min(1).max(60).optional(),
  customization: z.record(z.string(), z.any()).optional(),
  slides: z.array(z.any()).optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await requireAuthenticatedUser();

    const { data: presentation, error } = await supabase
      .from("presentations")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error || !presentation) {
      throw new AppError("Presentation not found.", 404, "NOT_FOUND");
    }

    const [{ data: slides }, { data: sources }, { data: exports }] = await Promise.all([
      supabase
        .from("slides")
        .select("*")
        .eq("presentation_id", id)
        .order("slide_number", { ascending: true }),
      supabase
        .from("research_sources")
        .select("*")
        .eq("presentation_id", id)
        .order("credibility_score", { ascending: false }),
      supabase
        .from("exports")
        .select("*")
        .eq("presentation_id", id)
        .order("created_at", { ascending: false }),
    ]);

    return NextResponse.json({
      presentation,
      slides: slides || [],
      sources: sources || [],
      exports: exports || [],
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await requireAuthenticatedUser();
    const body = await request.json();
    const parsed = patchPresentationSchema.parse(body);

    const { data: existing, error: fetchErr } = await supabase
      .from("presentations")
      .select("id")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchErr || !existing) {
      throw new AppError("Presentation not found.", 404, "NOT_FOUND");
    }

    const updates: Record<string, unknown> = {};
    if (parsed.title !== undefined) updates.title = parsed.title;
    if (parsed.templateId !== undefined) updates.template_id = parsed.templateId;
    if (parsed.customization !== undefined) updates.customization = parsed.customization;
    if (parsed.slides !== undefined) updates.slide_count = parsed.slides.length;

    if (Object.keys(updates).length > 0) {
      const { error: upErr } = await supabase
        .from("presentations")
        .update(updates)
        .eq("id", id)
        .eq("user_id", user.id);

      if (upErr) {
        throw new AppError(`Failed to update presentation: ${upErr.message}`, 500, "DB_UPDATE_ERROR");
      }
    }

    if (parsed.slides) {
      const normalizedSlides = (parsed.slides as SlideContent[]).map((s, idx) => ({
        ...s,
        slideNumber: idx + 1,
      }));

      // Replace slides atomically for clean reordering/add/delete
      const { error: delErr } = await supabase
        .from("slides")
        .delete()
        .eq("presentation_id", id);

      if (delErr) {
        throw new AppError(`Failed to sync slides: ${delErr.message}`, 500, "DB_UPDATE_ERROR");
      }

      if (normalizedSlides.length > 0) {
        const rows = normalizedSlides.map((s) => ({
          presentation_id: id,
          slide_number: s.slideNumber,
          slide_content_json: s,
          layout_type: s.layoutType,
          speaker_notes: s.speakerNotes || "",
        }));
        const { error: insErr } = await supabase.from("slides").insert(rows);
        if (insErr) {
          throw new AppError(`Failed to save slides: ${insErr.message}`, 500, "DB_UPDATE_ERROR");
        }
      }
    }

    return NextResponse.json({ ok: true, updatedAt: new Date().toISOString() });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await requireAuthenticatedUser();

    const { error } = await supabase
      .from("presentations")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      throw new AppError(`Failed to delete presentation: ${error.message}`, 500, "DB_DELETE_ERROR");
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const { supabase, user } = await requireAuthenticatedUser();
    const body = await request.json().catch(() => ({}));

    if (body?.action !== "duplicate") {
      throw new AppError("Unsupported action.", 400, "BAD_REQUEST");
    }

    const { data: orig, error: fetchErr } = await supabase
      .from("presentations")
      .select("*")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (fetchErr || !orig) {
      throw new AppError("Presentation not found.", 404, "NOT_FOUND");
    }

    const { data: copy, error: copyErr } = await supabase
      .from("presentations")
      .insert({
        user_id: user.id,
        title: `${orig.title} (Copy)`,
        topic: orig.topic,
        description: orig.description,
        presentation_type: orig.presentation_type,
        slide_count: orig.slide_count,
        template_id: orig.template_id,
        language: orig.language,
        research_depth: orig.research_depth,
        customization: orig.customization,
        outline_json: orig.outline_json,
        status: orig.status,
      })
      .select()
      .single();

    if (copyErr || !copy) {
      throw new AppError(`Failed to duplicate presentation: ${copyErr?.message}`, 500, "DB_INSERT_ERROR");
    }

    const [{ data: slides }, { data: sources }] = await Promise.all([
      supabase.from("slides").select("*").eq("presentation_id", id).order("slide_number"),
      supabase.from("research_sources").select("*").eq("presentation_id", id),
    ]);

    if (slides && slides.length > 0) {
      await supabase.from("slides").insert(
        slides.map((s) => ({
          presentation_id: copy.id,
          slide_number: s.slide_number,
          slide_content_json: s.slide_content_json,
          layout_type: s.layout_type,
          speaker_notes: s.speaker_notes,
        }))
      );
    }

    if (sources && sources.length > 0) {
      await supabase.from("research_sources").insert(
        sources.map((src) => ({
          presentation_id: copy.id,
          source_key: src.source_key,
          source_url: src.source_url,
          source_title: src.source_title,
          publisher: src.publisher,
          authority_tier: src.authority_tier,
          credibility_score: src.credibility_score,
          publication_date: src.publication_date,
          access_date: src.access_date,
          relevant_information: src.relevant_information,
          verified_claims: src.verified_claims,
        }))
      );
    }

    return NextResponse.json({ presentation: copy }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}
