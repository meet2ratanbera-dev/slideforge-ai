import { PDFDocument, PDFName, PDFString, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type {
  CitationStyle,
  DiagramSpec,
  PresentationCustomization,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";
import { getTemplateById, resolveSlideColors } from "@/lib/slides/templates";
import { formatSourceCitation } from "@/lib/research/citations";
import { layoutDiagramNodes } from "@/lib/visuals/diagram-engine";

const PAGE_W = 960; // 16:9 widescreen in PDF points (13.333" x 72)
const PAGE_H = 540; // (7.5" x 72)

function hexToRgb(hex: string) {
  const clean = hex.replace(/^#/, "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const num = parseInt(full || "000000", 16);
  return rgb(((num >> 16) & 255) / 255, ((num >> 8) & 255) / 255, (num & 255) / 255);
}

function sanitizeWinAnsi(text: string): string {
  return (text || "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/\u2026/g, "...")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, " ");
}

function wrapText(text: string, font: PDFFont, fontSize: number, maxWidth: number): string[] {
  const safe = sanitizeWinAnsi(text);
  const words = safe.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawWrappedText(params: {
  page: PDFPage;
  text: string;
  x: number;
  topY: number;
  maxWidth: number;
  maxLines?: number;
  font: PDFFont;
  fontSize: number;
  lineHeight: number;
  color: ReturnType<typeof rgb>;
}): number {
  const lines = wrapText(params.text, params.font, params.fontSize, params.maxWidth);
  const limit = params.maxLines ? lines.slice(0, params.maxLines) : lines;

  limit.forEach((line, i) => {
    const y = PAGE_H - (params.topY + params.fontSize + i * params.lineHeight);
    params.page.drawText(line, {
      x: params.x,
      y,
      size: params.fontSize,
      font: params.font,
      color: params.color,
    });
  });

  return limit.length * params.lineHeight;
}

function drawCard(
  page: PDFPage,
  x: number,
  topY: number,
  w: number,
  h: number,
  fill: ReturnType<typeof rgb>,
  border: ReturnType<typeof rgb>
) {
  page.drawRectangle({
    x,
    y: PAGE_H - topY - h,
    width: w,
    height: h,
    color: fill,
    borderColor: border,
    borderWidth: 1,
  });
}

function renderDiagramVectorToPdf(params: {
  page: PDFPage;
  spec: DiagramSpec;
  boxX: number;
  boxTopY: number;
  boxW: number;
  boxH: number;
  surfColor: ReturnType<typeof rgb>;
  borderColor: ReturnType<typeof rgb>;
  primaryColor: ReturnType<typeof rgb>;
  secondaryColor: ReturnType<typeof rgb>;
  textColor: ReturnType<typeof rgb>;
  mutedColor: ReturnType<typeof rgb>;
  headingFont: PDFFont;
  bodyFont: PDFFont;
}) {
  const {
    page,
    spec,
    boxX,
    boxTopY,
    boxW,
    boxH,
    surfColor,
    borderColor,
    primaryColor,
    secondaryColor,
    textColor,
    mutedColor,
    headingFont,
    bodyFont,
  } = params;

  drawCard(page, boxX, boxTopY, boxW, boxH, surfColor, borderColor);

  const positioned = layoutDiagramNodes(
    spec.nodes || [],
    spec.edges || [],
    spec.diagramType,
    spec.direction
  );
  const posMap = new Map(positioned.map((n) => [n.id, n]));
  const sx = (boxW - 24) / 840;
  const sy = (boxH - 24) / 400;
  const ox = boxX + 12;
  const oy = boxTopY + 12;

  (spec.edges || []).forEach((edge, idx) => {
    const from = posMap.get(edge.from);
    const to = posMap.get(edge.to);
    if (!from || !to) return;
    const x1 = ox + from.x * sx;
    const y1 = PAGE_H - (oy + from.y * sy);
    const x2 = ox + to.x * sx;
    const y2 = PAGE_H - (oy + to.y * sy);

    page.drawLine({
      start: { x: x1, y: y1 },
      end: { x: x2, y: y2 },
      thickness: 1.5,
      color: idx % 2 === 0 ? primaryColor : secondaryColor,
    });
  });

  positioned.forEach((n, idx) => {
    const nw = Math.max(70, n.w * sx);
    const nh = Math.max(36, n.h * sy);
    const nx = ox + n.x * sx - nw / 2;
    const nTopY = oy + n.y * sy - nh / 2;
    const accent = idx % 2 === 0 ? primaryColor : secondaryColor;

    drawCard(page, nx, nTopY, nw, nh, surfColor, accent);
    page.drawRectangle({
      x: nx,
      y: PAGE_H - nTopY - 3,
      width: nw,
      height: 3,
      color: accent,
    });

    drawWrappedText({
      page,
      text: n.label,
      x: nx + 6,
      topY: nTopY + 9,
      maxWidth: nw - 12,
      maxLines: 2,
      font: headingFont,
      fontSize: 9,
      lineHeight: 11,
      color: textColor,
    });
    if (n.sublabel) {
      drawWrappedText({
        page,
        text: n.sublabel,
        x: nx + 6,
        topY: nTopY + 31,
        maxWidth: nw - 12,
        maxLines: 1,
        font: bodyFont,
        fontSize: 7.5,
        lineHeight: 10,
        color: mutedColor,
      });
    }
  });
}

function addLinkAnnotation(
  pdfDoc: PDFDocument,
  page: PDFPage,
  x: number,
  topY: number,
  w: number,
  h: number,
  url: string
) {
  try {
    const linkAnnotation = pdfDoc.context.obj({
      Type: "Annot",
      Subtype: "Link",
      Rect: [x, PAGE_H - topY - h, x + w, PAGE_H - topY],
      Border: [0, 0, 0],
      A: {
        Type: "Action",
        S: "URI",
        URI: PDFString.of(url),
      },
    });
    const ref = pdfDoc.context.register(linkAnnotation);
    const existingAnnots = page.node.lookup(PDFName.of("Annots"));
    if (existingAnnots && "push" in existingAnnots && typeof existingAnnots.push === "function") {
      existingAnnots.push(ref);
    } else {
      page.node.set(PDFName.of("Annots"), pdfDoc.context.obj([ref]));
    }
  } catch {
    // Ignore malformed URI annotation
  }
}

async function tryEmbedImage(pdfDoc: PDFDocument, url?: string) {
  if (!url || !url.startsWith("http")) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const ct = res.headers.get("content-type") || "";
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (ct.includes("png")) return await pdfDoc.embedPng(bytes);
    if (ct.includes("jpeg") || ct.includes("jpg")) return await pdfDoc.embedJpg(bytes);
    return null;
  } catch {
    return null;
  }
}

export async function generatePdfBuffer(params: {
  title: string;
  templateId: string;
  customization?: Partial<PresentationCustomization>;
  slides: SlideContent[];
  sources: ResearchSource[];
}): Promise<Buffer> {
  const { title, templateId, customization, slides, sources } = params;
  const tpl = getTemplateById(templateId);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(sanitizeWinAnsi(title));
  pdfDoc.setAuthor("SlideForge AI");
  pdfDoc.setCreator("SlideForge AI Unified Export Engine");

  const useSerifHeading = tpl.typography.headingFont.toLowerCase().includes("georgia");
  const headingFont = await pdfDoc.embedFont(
    useSerifHeading ? StandardFonts.TimesRomanBold : StandardFonts.HelveticaBold
  );
  const bodyFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const italicFont = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

  const sourceMap = new Map(sources.map((s) => [s.sourceKey, s]));

  for (let idx = 0; idx < slides.length; idx++) {
    const slideData = slides[idx];
    const colors = resolveSlideColors(templateId, customization, slideData.styleOverrides);

    const bgColor = hexToRgb(colors.background);
    const surfColor = hexToRgb(colors.surface);
    const surfAltColor = hexToRgb(colors.surfaceAlt);
    const textColor = hexToRgb(colors.textPrimary);
    const mutedColor = hexToRgb(colors.textSecondary);
    const primaryColor = hexToRgb(colors.primary);
    const secondaryColor = hexToRgb(colors.secondary);
    const borderColor = hexToRgb(colors.border);

    const page = pdfDoc.addPage([PAGE_W, PAGE_H]);

    page.drawRectangle({
      x: 0,
      y: 0,
      width: PAGE_W,
      height: PAGE_H,
      color: bgColor,
    });

    if (slideData.layoutType === "title" || slideData.layoutType === "minimal_title") {
      page.drawRectangle({
        x: 60,
        y: PAGE_H - 155,
        width: 68,
        height: 5,
        color: primaryColor,
      });

      const titleH = drawWrappedText({
        page,
        text: slideData.title,
        x: 60,
        topY: 175,
        maxWidth: 830,
        maxLines: 3,
        font: headingFont,
        fontSize: 34,
        lineHeight: 42,
        color: textColor,
      });

      if (slideData.subtitle || slideData.mainContent) {
        drawWrappedText({
          page,
          text: slideData.subtitle || slideData.mainContent,
          x: 60,
          topY: 192 + titleH,
          maxWidth: 780,
          maxLines: 3,
          font: bodyFont,
          fontSize: 16,
          lineHeight: 23,
          color: mutedColor,
        });
      }

      page.drawText("SlideForge AI - Research-Backed Presentation", {
        x: 60,
        y: 36,
        size: 10,
        font: bodyFont,
        color: mutedColor,
      });

      page.drawRectangle({
        x: 0,
        y: 0,
        width: PAGE_W,
        height: 10,
        color: primaryColor,
      });
      continue;
    }

    if (slideData.layoutType === "section_divider") {
      page.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: PAGE_H, color: surfAltColor });
      drawWrappedText({
        page,
        text: `SECTION ${String(slideData.slideNumber).padStart(2, "0")}`,
        x: 72,
        topY: 160,
        maxWidth: 300,
        font: headingFont,
        fontSize: 11,
        lineHeight: 16,
        color: primaryColor,
      });
      drawWrappedText({
        page,
        text: slideData.title,
        x: 72,
        topY: 190,
        maxWidth: 800,
        maxLines: 2,
        font: headingFont,
        fontSize: 32,
        lineHeight: 40,
        color: textColor,
      });
      continue;
    }

    // Standard header
    page.drawRectangle({
      x: 48,
      y: PAGE_H - 36,
      width: 36,
      height: 4,
      color: primaryColor,
    });

    drawWrappedText({
      page,
      text: slideData.title,
      x: 48,
      topY: 44,
      maxWidth: 840,
      maxLines: 1,
      font: headingFont,
      fontSize: 21,
      lineHeight: 26,
      color: textColor,
    });

    if (slideData.subtitle || slideData.centralMessage) {
      drawWrappedText({
        page,
        text: slideData.subtitle || slideData.centralMessage || "",
        x: 48,
        topY: 74,
        maxWidth: 840,
        maxLines: 1,
        font: bodyFont,
        fontSize: 11.5,
        lineHeight: 16,
        color: mutedColor,
      });
    }

    const contentTop = slideData.subtitle || slideData.centralMessage ? 104 : 88;
    const contentHeight = 382;

    switch (slideData.layoutType) {
      case "two_column":
      case "two_column_comparison": {
        const isComparison = slideData.layoutType === "two_column_comparison";
        const cols = slideData.comparisonColumns?.length
          ? slideData.comparisonColumns.slice(0, 2)
          : [
              {
                heading: isComparison ? "Key Advantages" : "Core Concepts",
                points: slideData.bulletPoints.slice(0, Math.ceil(slideData.bulletPoints.length / 2)),
              },
              {
                heading: isComparison ? "Considerations" : "Implications",
                points: slideData.bulletPoints.slice(Math.ceil(slideData.bulletPoints.length / 2)),
              },
            ];
        cols.forEach((col, cIdx) => {
          const x = cIdx === 0 ? 48 : 492;
          const colW = 420;
          drawCard(page, x, contentTop, colW, contentHeight, surfColor, borderColor);
          page.drawRectangle({
            x,
            y: PAGE_H - contentTop - 5,
            width: colW,
            height: 5,
            color: cIdx === 0 ? primaryColor : secondaryColor,
          });
          drawWrappedText({
            page,
            text: col.heading,
            x: x + 20,
            topY: contentTop + 22,
            maxWidth: colW - 40,
            maxLines: 1,
            font: headingFont,
            fontSize: 14,
            lineHeight: 18,
            color: textColor,
          });
          let yOff = contentTop + 56;
          col.points.slice(0, 6).forEach((pt) => {
            const h = drawWrappedText({
              page,
              text: `- ${pt}`,
              x: x + 20,
              topY: yOff,
              maxWidth: colW - 40,
              maxLines: 3,
              font: bodyFont,
              fontSize: 11.5,
              lineHeight: 16,
              color: mutedColor,
            });
            yOff += h + 10;
          });
        });
        break;
      }

      case "three_column_cards": {
        const cards =
          slideData.cards && slideData.cards.length > 0
            ? slideData.cards.slice(0, 3)
            : slideData.bulletPoints.slice(0, 3).map((bp, i) => ({
                title: bp.split(/[:.—-]/)[0].trim() || `Pillar ${i + 1}`,
                body: bp,
                metric: slideData.statistics[i]?.value,
              }));
        cards.forEach((card, i) => {
          const x = 48 + i * 294;
          drawCard(page, x, contentTop + 10, 276, contentHeight - 20, surfColor, borderColor);
          drawWrappedText({
            page,
            text: `0${i + 1}${card.metric ? `  ·  ${card.metric}` : ""}`,
            x: x + 16,
            topY: contentTop + 28,
            maxWidth: 244,
            maxLines: 1,
            font: headingFont,
            fontSize: 12,
            lineHeight: 16,
            color: i % 2 === 0 ? primaryColor : secondaryColor,
          });
          const th = drawWrappedText({
            page,
            text: card.title,
            x: x + 16,
            topY: contentTop + 58,
            maxWidth: 244,
            maxLines: 2,
            font: headingFont,
            fontSize: 13,
            lineHeight: 17,
            color: textColor,
          });
          drawWrappedText({
            page,
            text: card.body,
            x: x + 16,
            topY: contentTop + 72 + th,
            maxWidth: 244,
            maxLines: 12,
            font: bodyFont,
            fontSize: 10.5,
            lineHeight: 15,
            color: mutedColor,
          });
        });
        break;
      }

      case "architecture_diagram":
      case "technical_diagram":
      case "infographic": {
        if (slideData.diagramSpec) {
          const hasBullets =
            slideData.layoutType !== "infographic" && slideData.bulletPoints.length > 0;
          const diagW = hasBullets ? 570 : 864;
          renderDiagramVectorToPdf({
            page,
            spec: slideData.diagramSpec,
            boxX: 48,
            boxTopY: contentTop,
            boxW: diagW,
            boxH: contentHeight,
            surfColor,
            borderColor,
            primaryColor,
            secondaryColor,
            textColor,
            mutedColor,
            headingFont,
            bodyFont,
          });

          if (hasBullets) {
            drawCard(page, 634, contentTop, 278, contentHeight, surfAltColor, borderColor);
            drawWrappedText({
              page,
              text: "Key Takeaways",
              x: 652,
              topY: contentTop + 18,
              maxWidth: 242,
              maxLines: 1,
              font: headingFont,
              fontSize: 13,
              lineHeight: 17,
              color: textColor,
            });
            let yOff = contentTop + 48;
            slideData.bulletPoints.slice(0, 5).forEach((b) => {
              const h = drawWrappedText({
                page,
                text: `- ${b}`,
                x: 652,
                topY: yOff,
                maxWidth: 242,
                maxLines: 4,
                font: bodyFont,
                fontSize: 10.5,
                lineHeight: 14,
                color: mutedColor,
              });
              yOff += h + 8;
            });
          }
          break;
        }
        // Fallback infographic cards
        drawCard(page, 48, contentTop, 864, contentHeight, surfColor, borderColor);
        let yOff = contentTop + 24;
        slideData.bulletPoints.slice(0, 5).forEach((b, i) => {
          const h = drawWrappedText({
            page,
            text: `0${i + 1}. ${b}`,
            x: 72,
            topY: yOff,
            maxWidth: 816,
            maxLines: 3,
            font: bodyFont,
            fontSize: 12,
            lineHeight: 16,
            color: textColor,
          });
          yOff += h + 14;
        });
        break;
      }

      case "timeline": {
        const items = (slideData.timelineItems || []).slice(0, 5);
        const count = Math.max(items.length, 1);
        const gap = 14;
        const cardW = (864 - (count - 1) * gap) / count;
        const trackY = contentTop + 62;

        page.drawLine({
          start: { x: 64, y: PAGE_H - trackY },
          end: { x: 896, y: PAGE_H - trackY },
          thickness: 2,
          color: primaryColor,
        });

        items.forEach((item, i) => {
          const x = 48 + i * (cardW + gap);
          const cx = x + cardW / 2;
          page.drawCircle({
            x: cx,
            y: PAGE_H - trackY,
            size: 7,
            color: i % 2 === 0 ? primaryColor : secondaryColor,
          });
          drawWrappedText({
            page,
            text: item.date,
            x: x + 4,
            topY: contentTop + 20,
            maxWidth: cardW - 8,
            maxLines: 1,
            font: headingFont,
            fontSize: 11.5,
            lineHeight: 15,
            color: primaryColor,
          });
          drawCard(page, x, trackY + 22, cardW, 250, surfColor, borderColor);
          const th = drawWrappedText({
            page,
            text: item.title,
            x: x + 12,
            topY: trackY + 38,
            maxWidth: cardW - 24,
            maxLines: 2,
            font: headingFont,
            fontSize: 11.5,
            lineHeight: 15,
            color: textColor,
          });
          drawWrappedText({
            page,
            text: item.description,
            x: x + 12,
            topY: trackY + 46 + th,
            maxWidth: cardW - 24,
            maxLines: 7,
            font: bodyFont,
            fontSize: 10,
            lineHeight: 14,
            color: mutedColor,
          });
        });
        break;
      }

      case "process_diagram": {
        if (slideData.diagramSpec) {
          renderDiagramVectorToPdf({
            page,
            spec: slideData.diagramSpec,
            boxX: 48,
            boxTopY: contentTop,
            boxW: 864,
            boxH: contentHeight,
            surfColor,
            borderColor,
            primaryColor,
            secondaryColor,
            textColor,
            mutedColor,
            headingFont,
            bodyFont,
          });
          break;
        }
        const steps = (slideData.processSteps || []).slice(0, 5);
        const count = Math.max(steps.length, 1);
        const gap = 16;
        const cardW = (864 - (count - 1) * gap) / count;
        steps.forEach((step, i) => {
          const x = 48 + i * (cardW + gap);
          drawCard(page, x, contentTop + 18, cardW, 315, surfColor, borderColor);
          page.drawRectangle({
            x: x + 14,
            y: PAGE_H - (contentTop + 34) - 24,
            width: 32,
            height: 24,
            color: i % 2 === 0 ? primaryColor : secondaryColor,
          });
          page.drawText(`${step.stepNumber || i + 1}`, {
            x: x + 25,
            y: PAGE_H - (contentTop + 50),
            size: 11,
            font: headingFont,
            color: rgb(1, 1, 1),
          });
          const th = drawWrappedText({
            page,
            text: step.title,
            x: x + 14,
            topY: contentTop + 74,
            maxWidth: cardW - 28,
            maxLines: 3,
            font: headingFont,
            fontSize: 12,
            lineHeight: 16,
            color: textColor,
          });
          drawWrappedText({
            page,
            text: step.description,
            x: x + 14,
            topY: contentTop + 86 + th,
            maxWidth: cardW - 28,
            maxLines: 9,
            font: bodyFont,
            fontSize: 10.5,
            lineHeight: 14.5,
            color: mutedColor,
          });
        });
        break;
      }

      case "statistical_dashboard": {
        const stats = slideData.statistics.slice(0, 4);
        const count = Math.max(stats.length, 1);
        const gap = 16;
        const cardW = (864 - (count - 1) * gap) / count;
        stats.forEach((st, i) => {
          const x = 48 + i * (cardW + gap);
          drawCard(page, x, contentTop + 6, cardW, 155, surfColor, borderColor);
          drawWrappedText({
            page,
            text: st.value,
            x: x + 14,
            topY: contentTop + 26,
            maxWidth: cardW - 28,
            maxLines: 1,
            font: headingFont,
            fontSize: 23,
            lineHeight: 28,
            color: i % 2 === 0 ? primaryColor : secondaryColor,
          });
          drawWrappedText({
            page,
            text: st.label,
            x: x + 14,
            topY: contentTop + 72,
            maxWidth: cardW - 28,
            maxLines: 2,
            font: headingFont,
            fontSize: 11,
            lineHeight: 14,
            color: textColor,
          });
          if (st.context) {
            drawWrappedText({
              page,
              text: st.context,
              x: x + 14,
              topY: contentTop + 114,
              maxWidth: cardW - 28,
              maxLines: 2,
              font: bodyFont,
              fontSize: 9.5,
              lineHeight: 13,
              color: mutedColor,
            });
          }
        });

        if (slideData.bulletPoints.length > 0) {
          drawCard(page, 48, contentTop + 180, 864, 185, surfAltColor, borderColor);
          let yOff = contentTop + 200;
          slideData.bulletPoints.slice(0, 4).forEach((b) => {
            const h = drawWrappedText({
              page,
              text: `- ${b}`,
              x: 68,
              topY: yOff,
              maxWidth: 824,
              maxLines: 2,
              font: bodyFont,
              fontSize: 11.5,
              lineHeight: 15,
              color: textColor,
            });
            yOff += h + 8;
          });
        }
        break;
      }

      case "data_visualization":
      case "bar_chart":
      case "line_chart":
      case "pie_chart": {
        drawCard(page, 48, contentTop, 560, contentHeight, surfColor, borderColor);
        const spec = slideData.chartSpec;
        if (spec && spec.labels.length > 0 && spec.datasets.length > 0) {
          drawWrappedText({
            page,
            text: spec.unit ? `${spec.title} (${spec.unit})` : spec.title,
            x: 68,
            topY: contentTop + 16,
            maxWidth: 520,
            maxLines: 1,
            font: headingFont,
            fontSize: 12.5,
            lineHeight: 16,
            color: textColor,
          });

          const plotX = 96;
          const plotTop = contentTop + 52;
          const plotW = 480;
          const plotH = 260;
          const baseY = PAGE_H - (plotTop + plotH);

          if (spec.type === "pie" || spec.type === "doughnut") {
            const values = spec.datasets[0].data.map((v) => Math.max(0, v));
            const total = values.reduce((a, b) => a + b, 0) || 1;
            const cx = 240;
            const cy = PAGE_H - (plotTop + 145);
            const r = 105;
            let startAngle = 0;

            values.forEach((val, vIdx) => {
              const sliceAngle = (val / total) * Math.PI * 2;
              const sliceColor = hexToRgb(colors.chartPalette[vIdx % colors.chartPalette.length]);
              const segments = Math.max(8, Math.ceil((sliceAngle / (Math.PI * 2)) * 48));
              for (let sIdx = 0; sIdx < segments; sIdx++) {
                const a1 = startAngle + (sliceAngle * sIdx) / segments;
                const a2 = startAngle + (sliceAngle * (sIdx + 1)) / segments;
                const p1x = cx + r * Math.cos(a1);
                const p1y = cy + r * Math.sin(a1);
                const p2x = cx + r * Math.cos(a2);
                const p2y = cy + r * Math.sin(a2);
                page.drawSvgPath(`M ${cx} ${cy} L ${p1x} ${p1y} L ${p2x} ${p2y} Z`, {
                  color: sliceColor,
                });
              }
              startAngle += sliceAngle;

              const ly = plotTop + 40 + vIdx * 28;
              page.drawRectangle({
                x: 380,
                y: PAGE_H - ly - 10,
                width: 10,
                height: 10,
                color: sliceColor,
              });
              const pct = ((val / total) * 100).toFixed(1);
              drawWrappedText({
                page,
                text: `${spec.labels[vIdx] || `Item ${vIdx + 1}`} (${pct}%)`,
                x: 398,
                topY: ly,
                maxWidth: 190,
                maxLines: 1,
                font: bodyFont,
                fontSize: 10,
                lineHeight: 14,
                color: textColor,
              });
            });

            if (spec.type === "doughnut") {
              page.drawCircle({ x: cx, y: cy, size: 48, color: surfColor });
            }
          } else {
            const allValues = spec.datasets.flatMap((d) => d.data);
            const maxVal = Math.max(...allValues, 1);

            page.drawLine({
              start: { x: plotX, y: baseY },
              end: { x: plotX + plotW, y: baseY },
              thickness: 1,
              color: borderColor,
            });
            page.drawLine({
              start: { x: plotX, y: baseY },
              end: { x: plotX, y: baseY + plotH },
              thickness: 1,
              color: borderColor,
            });

            const n = spec.labels.length;
            const slotW = plotW / Math.max(n, 1);

            if (spec.type === "line" || spec.type === "area") {
              spec.datasets.forEach((ds, dIdx) => {
                const lineColor = hexToRgb(colors.chartPalette[dIdx % colors.chartPalette.length]);
                const pts = spec.labels.map((_, lIdx) => ({
                  x: plotX + lIdx * slotW + slotW / 2,
                  y: baseY + ((ds.data[lIdx] || 0) / maxVal) * (plotH - 25),
                }));
                for (let p = 0; p < pts.length - 1; p++) {
                  page.drawLine({
                    start: pts[p],
                    end: pts[p + 1],
                    thickness: 2.2,
                    color: lineColor,
                  });
                }
                pts.forEach((pt, lIdx) => {
                  page.drawCircle({ x: pt.x, y: pt.y, size: 4, color: lineColor });
                  if (dIdx === 0) {
                    drawWrappedText({
                      page,
                      text: spec.labels[lIdx] || "",
                      x: plotX + lIdx * slotW + 4,
                      topY: plotTop + plotH + 8,
                      maxWidth: slotW - 8,
                      maxLines: 2,
                      font: bodyFont,
                      fontSize: 9,
                      lineHeight: 11,
                      color: mutedColor,
                    });
                  }
                });
              });
            } else {
              // Bar / Horizontal Bar / Radar / Scatter fallback vector bar view
              const seriesCount = spec.datasets.length;
              const barW = Math.min(36, (slotW * 0.7) / seriesCount);

              spec.labels.forEach((label, lIdx) => {
                spec.datasets.forEach((ds, dIdx) => {
                  const val = Math.max(0, ds.data[lIdx] || 0);
                  const barH = (val / maxVal) * (plotH - 25);
                  const bx = plotX + lIdx * slotW + slotW * 0.15 + dIdx * (barW + 2);
                  page.drawRectangle({
                    x: bx,
                    y: baseY,
                    width: barW,
                    height: barH,
                    color: hexToRgb(colors.chartPalette[dIdx % colors.chartPalette.length]),
                  });
                });

                drawWrappedText({
                  page,
                  text: label,
                  x: plotX + lIdx * slotW + 4,
                  topY: plotTop + plotH + 8,
                  maxWidth: slotW - 8,
                  maxLines: 2,
                  font: bodyFont,
                  fontSize: 9,
                  lineHeight: 11,
                  color: mutedColor,
                });
              });
            }
          }
        }

        drawCard(page, 628, contentTop, 284, contentHeight, surfAltColor, borderColor);
        drawWrappedText({
          page,
          text: "Key Insights",
          x: 648,
          topY: contentTop + 20,
          maxWidth: 244,
          maxLines: 1,
          font: headingFont,
          fontSize: 13,
          lineHeight: 17,
          color: textColor,
        });
        let yOff = contentTop + 52;
        (slideData.bulletPoints.length ? slideData.bulletPoints : [slideData.mainContent])
          .filter(Boolean)
          .slice(0, 5)
          .forEach((b) => {
            const h = drawWrappedText({
              page,
              text: `- ${b}`,
              x: 648,
              topY: yOff,
              maxWidth: 244,
              maxLines: 4,
              font: bodyFont,
              fontSize: 10.5,
              lineHeight: 14.5,
              color: mutedColor,
            });
            yOff += h + 8;
          });
        break;
      }

      case "quote": {
        drawCard(page, 84, contentTop + 34, 792, 280, surfColor, borderColor);
        page.drawRectangle({
          x: 84,
          y: PAGE_H - (contentTop + 34) - 280,
          width: 8,
          height: 280,
          color: primaryColor,
        });
        const qh = drawWrappedText({
          page,
          text: `"${slideData.quoteText || slideData.mainContent}"`,
          x: 124,
          topY: contentTop + 74,
          maxWidth: 710,
          maxLines: 5,
          font: italicFont,
          fontSize: 19,
          lineHeight: 28,
          color: textColor,
        });
        if (slideData.quoteAuthor) {
          drawWrappedText({
            page,
            text: `-- ${slideData.quoteAuthor}`,
            x: 124,
            topY: contentTop + 96 + qh,
            maxWidth: 700,
            maxLines: 1,
            font: headingFont,
            fontSize: 13,
            lineHeight: 18,
            color: primaryColor,
          });
        }
        break;
      }

      case "case_study": {
        const cs = slideData.caseStudy || {
          organization: slideData.subtitle || "Case Study",
          challenge: slideData.bulletPoints[0] || slideData.mainContent,
          solution: slideData.bulletPoints[1] || "Strategic intervention",
          outcome: slideData.bulletPoints[2] || "Measured impact",
        };
        drawWrappedText({
          page,
          text: cs.organization,
          x: 48,
          topY: contentTop,
          maxWidth: 864,
          maxLines: 1,
          font: headingFont,
          fontSize: 14,
          lineHeight: 18,
          color: primaryColor,
        });
        const cols = [
          { title: "CHALLENGE", text: cs.challenge, color: secondaryColor },
          { title: "SOLUTION", text: cs.solution, color: primaryColor },
          { title: "OUTCOME", text: cs.outcome, color: secondaryColor },
        ];
        cols.forEach((c, i) => {
          const x = 48 + i * 294;
          drawCard(page, x, contentTop + 34, 276, 330, surfColor, borderColor);
          drawWrappedText({
            page,
            text: c.title,
            x: x + 16,
            topY: contentTop + 52,
            maxWidth: 244,
            maxLines: 1,
            font: headingFont,
            fontSize: 10.5,
            lineHeight: 14,
            color: c.color,
          });
          drawWrappedText({
            page,
            text: c.text,
            x: x + 16,
            topY: contentTop + 82,
            maxWidth: 244,
            maxLines: 14,
            font: bodyFont,
            fontSize: 11,
            lineHeight: 15.5,
            color: textColor,
          });
        });
        break;
      }

      case "references": {
        drawCard(page, 48, contentTop, 864, contentHeight, surfColor, borderColor);
        let yOff = contentTop + 18;
        slideData.bulletPoints.slice(0, 10).forEach((line, i) => {
          const h = drawWrappedText({
            page,
            text: `${i + 1}. ${line}`,
            x: 68,
            topY: yOff,
            maxWidth: 824,
            maxLines: 2,
            font: bodyFont,
            fontSize: 9.5,
            lineHeight: 13,
            color: textColor,
          });
          const src = sources[i];
          if (src?.sourceUrl) {
            addLinkAnnotation(pdfDoc, page, 68, yOff, 824, h, src.sourceUrl);
          }
          yOff += h + 6;
        });
        break;
      }

      default: {
        const hasImage = Boolean(slideData.imageSuggestion);
        const textW = hasImage ? 510 : 864;
        let yOff = contentTop;

        if (slideData.mainContent) {
          const mh = drawWrappedText({
            page,
            text: slideData.mainContent,
            x: 48,
            topY: yOff,
            maxWidth: textW,
            maxLines: 4,
            font: bodyFont,
            fontSize: 12.5,
            lineHeight: 18,
            color: textColor,
          });
          yOff += mh + 14;
        }

        slideData.bulletPoints.slice(0, 6).forEach((b) => {
          const bh = drawWrappedText({
            page,
            text: `- ${b}`,
            x: 48,
            topY: yOff,
            maxWidth: textW,
            maxLines: 3,
            font: bodyFont,
            fontSize: 11.5,
            lineHeight: 16.5,
            color: mutedColor,
          });
          yOff += bh + 9;
        });

        if (hasImage && slideData.imageSuggestion) {
          drawCard(page, 582, contentTop, 330, 270, surfAltColor, borderColor);
          const embedded = await tryEmbedImage(pdfDoc, slideData.imageSuggestion.imageUrl);
          if (embedded) {
            const dims = embedded.scaleToFit(314, 254);
            page.drawImage(embedded, {
              x: 582 + (330 - dims.width) / 2,
              y: PAGE_H - (contentTop + 270) + (270 - dims.height) / 2,
              width: dims.width,
              height: dims.height,
            });
          } else {
            drawWrappedText({
              page,
              text: `Visual Illustration: ${slideData.imageSuggestion.query}`,
              x: 604,
              topY: contentTop + 100,
              maxWidth: 286,
              maxLines: 4,
              font: bodyFont,
              fontSize: 10.5,
              lineHeight: 15,
              color: mutedColor,
            });
          }
          if (slideData.imageSuggestion.caption) {
            drawWrappedText({
              page,
              text: slideData.imageSuggestion.caption,
              x: 582,
              topY: contentTop + 282,
              maxWidth: 330,
              maxLines: 3,
              font: italicFont,
              fontSize: 10,
              lineHeight: 14,
              color: mutedColor,
            });
          }
        }
        break;
      }
    }

    let fx = 48;
    slideData.sourceKeys.slice(0, 4).forEach((k) => {
      const src = sourceMap.get(k);
      const label = src ? `[${k}] ${sanitizeWinAnsi(src.publisher)}` : `[${k}]`;
      page.drawText(label, {
        x: fx,
        y: 22,
        size: 8.5,
        font: bodyFont,
        color: primaryColor,
      });
      const lw = bodyFont.widthOfTextAtSize(label, 8.5);
      if (src?.sourceUrl) {
        addLinkAnnotation(pdfDoc, page, fx, PAGE_H - 34, lw, 14, src.sourceUrl);
      }
      fx += lw + 14;
    });

    const pageNumText = `${idx + 1} / ${slides.length}`;
    const pw = bodyFont.widthOfTextAtSize(pageNumText, 9);
    page.drawText(pageNumText, {
      x: PAGE_W - 48 - pw,
      y: 22,
      size: 9,
      font: bodyFont,
      color: mutedColor,
    });
  }

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

export function buildOutlineMarkdown(params: {
  title: string;
  topic: string;
  slides: SlideContent[];
  sources: ResearchSource[];
  citationStyle?: CitationStyle;
}): string {
  const lines: string[] = [
    `# ${params.title}`,
    `> Topic: ${params.topic}`,
    `> Generated by SlideForge AI — Research Deeply. Design Brilliantly.`,
    "",
  ];

  for (const s of params.slides) {
    lines.push(`## Slide ${s.slideNumber}: ${s.title} (${s.layoutType})`);
    if (s.subtitle) lines.push(`*${s.subtitle}*`);
    if (s.mainContent) lines.push("", s.mainContent);
    if (s.bulletPoints.length > 0) {
      lines.push("");
      s.bulletPoints.forEach((b) => lines.push(`- ${b}`));
    }
    if (s.speakerNotes) {
      lines.push("", `**Speaker Notes:** ${s.speakerNotes}`);
    }
    lines.push("");
  }

  if (params.sources.length > 0) {
    lines.push("## Verified Research Sources", "");
    params.sources.forEach((src) => {
      lines.push(`- ${formatSourceCitation(src, params.citationStyle || "APA")}`);
    });
  }

  return lines.join("\n");
}
