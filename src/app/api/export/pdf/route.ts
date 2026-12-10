import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { exportRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { generatePdfBuffer } from "@/lib/export/pdf";
import { sanitizeFilename } from "@/lib/utils";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const rate = checkRateLimit(`${getClientIdentifier(request, user.id)}:export-pdf`, 20, 60_000);
    if (!rate.allowed) {
      throw new AppError("Export rate limit reached. Please wait a moment.", 429, "RATE_LIMITED");
    }

    const body = await request.json();
    const parsed = exportRequestSchema.parse(body);

    const buffer = await generatePdfBuffer({
      title: parsed.title,
      templateId: parsed.templateId,
      customization: parsed.customization,
      slides: parsed.slides,
      sources: parsed.sources,
    });

    const filename = `${sanitizeFilename(parsed.title)}.pdf`;

    if (parsed.presentationId) {
      const storagePath = `${user.id}/${parsed.presentationId}/${Date.now()}-${filename}`;
      const admin = createAdminClient();
      const storageClient = admin || supabase;
      const { error: uploadErr } = await storageClient.storage
        .from("slideforge-exports")
        .upload(storagePath, buffer, {
          contentType: "application/pdf",
          upsert: true,
        });

      if (!uploadErr) {
        await supabase.from("exports").insert({
          presentation_id: parsed.presentationId,
          file_type: "pdf",
          storage_path: storagePath,
          file_size_bytes: buffer.byteLength,
        });
      }
    }

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(buffer.byteLength),
      },
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
