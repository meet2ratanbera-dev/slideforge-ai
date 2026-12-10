import { NextResponse } from "next/server";
import { extractText } from "unpdf";
import mammoth from "mammoth";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";

const MAX_FILE_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB
const ALLOWED_EXTENSIONS = [".pdf", ".docx", ".txt", ".md"];

export async function POST(request: Request) {
  try {
    const rate = checkRateLimit(`${getClientIdentifier(request)}:parse-doc`, 20, 60_000);
    if (!rate.allowed) {
      throw new AppError("Too many upload requests. Please wait a moment.", 429, "RATE_LIMITED");
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      throw new AppError("No file provided in form-data field 'file'.", 400, "NO_FILE");
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new AppError("File exceeds maximum allowed size of 8 MB.", 400, "FILE_TOO_LARGE");
    }

    const lowerName = file.name.toLowerCase();
    const ext = ALLOWED_EXTENSIONS.find((e) => lowerName.endsWith(e));
    if (!ext) {
      throw new AppError(
        "Unsupported file format. Upload a PDF, DOCX, TXT, or Markdown file.",
        400,
        "UNSUPPORTED_FILE_TYPE"
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    let extractedText = "";

    if (ext === ".pdf") {
      const pdfResult = await extractText(new Uint8Array(arrayBuffer), { mergePages: true });
      extractedText = Array.isArray(pdfResult.text)
        ? pdfResult.text.join("\n")
        : String(pdfResult.text || "");
    } else if (ext === ".docx") {
      const result = await mammoth.extractRawText({ buffer: Buffer.from(arrayBuffer) });
      extractedText = result.value || "";
    } else {
      extractedText = new TextDecoder("utf-8").decode(arrayBuffer);
    }

    const cleaned = extractedText.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

    if (!cleaned) {
      throw new AppError(
        "Could not extract readable text from the uploaded document.",
        422,
        "EMPTY_DOCUMENT_TEXT"
      );
    }

    const truncated = cleaned.slice(0, 35000);

    return NextResponse.json({
      fileName: file.name,
      text: truncated,
      charCount: truncated.length,
      wasTruncated: cleaned.length > 35000,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}
