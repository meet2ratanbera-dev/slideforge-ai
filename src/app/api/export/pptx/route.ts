import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { exportRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { generatePptxBuffer } from "@/lib/export/pptx";
import { sanitizeFilename } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const rate = checkRateLimit(`${getClientIdentifier(request, user.id)}:export-pptx`, 20, 60_000);
    if (!rate.allowed) {
      throw new AppError("Export rate limit reached. Please wait a moment.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const parsed = exportRequestSchema.parse(body);

    const buffer = await generatePptxBuffer({
      title: parsed.title,
      templateId: parsed.templateId,
      customization: parsed.customization,
      slides: parsed.slides,
      sources: parsed.sources,
    });

    const filename = `${sanitizeFilename(parsed.title)}.pptx`;

    // Archive export in Supabase Storage + exports table when presentationId is provided
    if (parsed.presentationId) {
      const storagePath = `${user.id}/${parsed.presentationId}/${Date.now()}-${filename}`;
      const admin = createAdminClient();
      const storageClient = admin || supabase;
      const { error: uploadErr } = await storageClient.storage
        .from("slideforge-exports")
        .upload(storagePath, buffer, {
          contentType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          upsert: true,
        });

      if (!uploadErr) {
        await supabase.from("exports").insert({
          presentation_id: parsed.presentationId,
          file_type: "pptx",
          storage_path: storagePath,
          file_size_bytes: buffer.byteLength,
        });
      }
    }

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.byteLength),
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
