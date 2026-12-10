import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { AppError, toErrorResponse } from "@/lib/security/errors";

const createSavedTemplateSchema = z.object({
  name: z.string().min(1).max(100),
  baseTemplateId: z.string().min(1).max(60),
  customization: z.record(z.string(), z.any()).default({}),
});

export async function GET() {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { data, error } = await supabase
      .from("saved_templates")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (error) {
      throw new AppError(`Failed to fetch saved templates: ${error.message}`, 500, "DB_QUERY_ERROR");
    }

    return NextResponse.json({ savedTemplates: data || [] });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const body = await request.json();
    const parsed = createSavedTemplateSchema.parse(body);

    const { data, error } = await supabase
      .from("saved_templates")
      .insert({
        user_id: user.id,
        name: parsed.name,
        base_template_id: parsed.baseTemplateId,
        customization: parsed.customization,
      })
      .select()
      .single();

    if (error) {
      throw new AppError(`Failed to save template: ${error.message}`, 500, "DB_INSERT_ERROR");
    }

    return NextResponse.json({ savedTemplate: data }, { status: 201 });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) throw new AppError("Missing template id.", 400, "BAD_REQUEST");

    const { error } = await supabase
      .from("saved_templates")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) {
      throw new AppError(`Failed to delete saved template: ${error.message}`, 500, "DB_DELETE_ERROR");
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
