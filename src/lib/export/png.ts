import { BRAND } from "@/config/brand";
import JSZip from "jszip";
import type { PresentationCustomization, SlideContent } from "@/types/presentation";
import { resolveSlideColors } from "@/lib/slides/templates";

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = (text || "").split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderSlideToPngBlob(params: {
  slide: SlideContent;
  totalSlides: number;
  templateId: string;
  customization?: Partial<PresentationCustomization>;
}): Promise<Blob> {
  const { slide, totalSlides, templateId, customization } = params;
  const W = 1920;
  const H = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable");

  const colors = resolveSlideColors(templateId, customization, slide.styleOverrides);

  // Background
  ctx.fillStyle = colors.background;
  ctx.fillRect(0, 0, W, H);

  if (slide.layoutType === "title") {
    ctx.fillStyle = colors.primary;
    ctx.fillRect(120, 320, 140, 10);

    ctx.fillStyle = colors.textPrimary;
    ctx.font = "bold 76px Inter, system-ui, sans-serif";
    const titleLines = wrapCanvasText(ctx, slide.title, 1620).slice(0, 3);
    titleLines.forEach((line, i) => {
      ctx.fillText(line, 120, 420 + i * 94);
    });

    if (slide.subtitle || slide.mainContent) {
      ctx.fillStyle = colors.textSecondary;
      ctx.font = "34px Inter, system-ui, sans-serif";
      const subLines = wrapCanvasText(ctx, slide.subtitle || slide.mainContent, 1520).slice(0, 3);
      subLines.forEach((line, i) => {
        ctx.fillText(line, 120, 460 + titleLines.length * 94 + i * 48);
      });
    }

    ctx.fillStyle = colors.textSecondary;
    ctx.font = "22px Inter, system-ui, sans-serif";
    ctx.fillText(BRAND.exportSignature, 120, 990);
    ctx.fillStyle = colors.primary;
    ctx.fillRect(0, H - 18, W, 18);
  } else {
    // Accent + Header
    ctx.fillStyle = colors.primary;
    ctx.fillRect(96, 72, 76, 8);

    ctx.fillStyle = colors.textPrimary;
    ctx.font = "bold 46px Inter, system-ui, sans-serif";
    ctx.fillText(slide.title.slice(0, 85), 96, 138);

    let bodyTop = 190;
    if (slide.subtitle) {
      ctx.fillStyle = colors.textSecondary;
      ctx.font = "24px Inter, system-ui, sans-serif";
      ctx.fillText(slide.subtitle.slice(0, 110), 96, 180);
      bodyTop = 230;
    }

    // Main content
    if (slide.mainContent) {
      ctx.fillStyle = colors.textPrimary;
      ctx.font = "27px Inter, system-ui, sans-serif";
      const mainLines = wrapCanvasText(ctx, slide.mainContent, 1700).slice(0, 4);
      mainLines.forEach((line, i) => {
        ctx.fillText(line, 96, bodyTop + i * 38);
      });
      bodyTop += mainLines.length * 38 + 28;
    }

    // Bullets or structured cards
    const bullets = slide.bulletPoints.length
      ? slide.bulletPoints
      : slide.processSteps?.map((s) => `${s.stepNumber}. ${s.title}: ${s.description}`) ||
        slide.timelineItems?.map((t) => `${t.date} — ${t.title}: ${t.description}`) ||
        slide.statistics?.map((st) => `${st.value} — ${st.label}`) ||
        [];

    ctx.font = "25px Inter, system-ui, sans-serif";
    bullets.slice(0, 6).forEach((b) => {
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(108, bodyTop - 8, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.textSecondary;
      const lines = wrapCanvasText(ctx, b, 1660).slice(0, 2);
      lines.forEach((line, li) => {
        ctx.fillText(line, 132, bodyTop + li * 34);
      });
      bodyTop += lines.length * 34 + 22;
    });

    // Footer
    ctx.strokeStyle = colors.border;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(96, H - 78);
    ctx.lineTo(W - 96, H - 78);
    ctx.stroke();

    ctx.fillStyle = colors.textSecondary;
    ctx.font = "20px Inter, system-ui, sans-serif";
    if (slide.sourceKeys.length > 0) {
      ctx.fillText(`Sources: ${slide.sourceKeys.map((k) => `[${k}]`).join(" ")}`, 96, H - 40);
    } else {
      ctx.fillText(BRAND.name, 96, H - 40);
    }

    const pageStr = `${slide.slideNumber} / ${totalSlides}`;
    const m = ctx.measureText(pageStr);
    ctx.fillText(pageStr, W - 96 - m.width, H - 40);
  }

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Failed to encode PNG"));
    }, "image/png");
  });
}

export async function exportSlidesPngZip(params: {
  title: string;
  slides: SlideContent[];
  templateId: string;
  customization?: Partial<PresentationCustomization>;
}): Promise<Blob> {
  const zip = new JSZip();
  for (let i = 0; i < params.slides.length; i++) {
    const blob = await renderSlideToPngBlob({
      slide: params.slides[i],
      totalSlides: params.slides.length,
      templateId: params.templateId,
      customization: params.customization,
    });
    const padded = String(i + 1).padStart(2, "0");
    zip.file(`slide-${padded}.png`, blob);
  }
  return await zip.generateAsync({ type: "blob" });
}
