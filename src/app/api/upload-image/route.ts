import { NextResponse } from "next/server";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { AppError, toErrorResponse } from "@/lib/security/errors";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];

export async function POST(request: Request) {
  try {
    const { supabase, user } = await requireAuthenticatedUser();
    const formData = await request.formData();
    const file = formData.get("file");
    const presentationId = String(formData.get("presentationId") || "misc");

    if (!(file instanceof File)) {
      throw new AppError("No image file provided.", 400, "NO_FILE");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new AppError("Image must be 5 MB or smaller.", 400, "FILE_TOO_LARGE");
    }
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      throw new AppError("Only PNG, JPEG, and WebP images are supported.", 400, "UNSUPPORTED_FILE_TYPE");
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
    const path = `${user.id}/${presentationId}/${Date.now()}-${safeName}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from("slideforge-assets")
      .upload(path, bytes, { contentType: file.type, upsert: true });

    if (uploadErr) {
      throw new AppError(`Storage upload failed: ${uploadErr.message}`, 500, "STORAGE_UPLOAD_ERROR");
    }

    const { data: signedData, error: signErr } = await supabase.storage
      .from("slideforge-assets")
      .createSignedUrl(path, 60 * 60 * 24 * 7);

    if (signErr || !signedData?.signedUrl) {
      throw new AppError("Failed to generate signed URL for uploaded image.", 500, "STORAGE_SIGN_ERROR");
    }

    return NextResponse.json({ url: signedData.signedUrl, path });
  } catch (error) {
    return toErrorResponse(error);
  }
}
