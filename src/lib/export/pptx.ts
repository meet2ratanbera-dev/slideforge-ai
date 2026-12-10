import PptxGenJS from "pptxgenjs";
import type {
  DiagramSpec,
  PresentationCustomization,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";
import { getTemplateById, resolveSlideColors } from "@/lib/slides/templates";
import { layoutDiagramNodes } from "@/lib/visuals/diagram-engine";

function stripHash(hex: string): string {
  return hex.replace(/^#/, "").slice(0, 6);
}

function truncateText(text: string, maxChars: number): string {
  if (!text) return "";
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1).trimEnd()}…`;
}

async function fetchImageAsDataUri(url?: string): Promise<string | null> {
  if (!url || !url.startsWith("http")) return null;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    if (!contentType.startsWith("image/")) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return `${contentType};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Renders DiagramSpec into native editable PowerPoint shapes, text boxes, and arrow connectors.
 */
function renderDiagramShapesToPptx(params: {
  pptx: PptxGenJS;
  slide: PptxGenJS.Slide;
  spec: DiagramSpec;
  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  surfHex: string;
  textHex: string;
  mutedHex: string;
  primaryHex: string;
  secondaryHex: string;
  borderHex: string;
  headingFont: string;
  bodyFont: string;
}) {
  const {
    pptx,
    slide,
    spec,
    boxX,
    boxY,
    boxW,
    boxH,
    surfHex,
    textHex,
    mutedHex,
    primaryHex,
    secondaryHex,
    borderHex,
    headingFont,
    bodyFont,
  } = params;

  slide.addShape(pptx.ShapeType.roundRect, {
    x: boxX,
    y: boxY,
    w: boxW,
    h: boxH,
    rectRadius: 0.08,
    fill: { color: surfHex },
    line: { color: borderHex, width: 1 },
  });

  const positioned = layoutDiagramNodes(
    spec.nodes || [],
    spec.edges || [],
    spec.diagramType,
    spec.direction
  );
  const posMap = new Map(positioned.map((n) => [n.id, n]));

  const scaleX = (boxW - 0.3) / 840;
  const scaleY = (boxH - 0.3) / 400;
  const offX = boxX + 0.15;
  const offY = boxY + 0.15;

  // Draw connector lines first
  (spec.edges || []).forEach((edge, idx) => {
    const from = posMap.get(edge.from);
    const to = posMap.get(edge.to);
    if (!from || !to) return;
    const x1 = offX + from.x * scaleX;
    const y1 = offY + from.y * scaleY;
    const x2 = offX + to.x * scaleX;
    const y2 = offY + to.y * scaleY;

    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const w = Math.abs(x2 - x1);
    const h = Math.abs(y2 - y1);
    const flipH = x2 < x1;
    const flipV = y2 < y1;

    slide.addShape(pptx.ShapeType.line, {
      x: minX,
      y: minY,
      w: Math.max(0.05, w),
      h: Math.max(0.05, h),
      flipH,
      flipV,
      line: {
        color: idx % 2 === 0 ? primaryHex : secondaryHex,
        width: 1.5,
        dashType: edge.style === "dashed" ? "dash" : "solid",
        endArrowType: "triangle",
      },
    });

    if (edge.label) {
      slide.addText(truncateText(edge.label, 18), {
        x: (x1 + x2) / 2 - 0.55,
        y: (y1 + y2) / 2 - 0.16,
        w: 1.1,
        h: 0.28,
        fontFace: bodyFont,
        fontSize: 8.5,
        bold: true,
        color: mutedHex,
        fill: { color: surfHex },
        align: "center",
        valign: "middle",
      });
    }
  });

  // Draw editable shapes for nodes
  positioned.forEach((n, idx) => {
    const nw = Math.max(1.1, n.w * scaleX);
    const nh = Math.max(0.55, n.h * scaleY);
    const nx = offX + n.x * scaleX - nw / 2;
    const ny = offY + n.y * scaleY - nh / 2;
    const accent = n.color ? stripHash(n.color) : idx % 2 === 0 ? primaryHex : secondaryHex;

    const shapeType =
      n.shape === "diamond"
        ? pptx.ShapeType.diamond
        : n.shape === "circle"
        ? pptx.ShapeType.ellipse
        : n.shape === "database"
        ? pptx.ShapeType.can
        : pptx.ShapeType.roundRect;

    slide.addShape(shapeType, {
      x: nx,
      y: ny,
      w: nw,
      h: nh,
      ...(shapeType === pptx.ShapeType.roundRect ? { rectRadius: 0.08 } : {}),
      fill: { color: surfHex },
      line: { color: accent, width: 1.75 },
    });

    const labelText = n.sublabel
      ? `${truncateText(n.label, 34)}\n${truncateText(n.sublabel, 34)}`
      : truncateText(n.label, 36);

    slide.addText(labelText, {
      x: nx + 0.06,
      y: ny + 0.04,
      w: nw - 0.12,
      h: nh - 0.08,
      fontFace: headingFont,
      fontSize: 10.5,
      bold: true,
      color: textHex,
      align: "center",
      valign: "middle",
    });
  });
}

export async function generatePptxBuffer(params: {
  title: string;
  templateId: string;
  customization?: Partial<PresentationCustomization>;
  slides: SlideContent[];
  sources: ResearchSource[];
}): Promise<Buffer> {
  const { title, templateId, customization, slides, sources } = params;
  const tpl = getTemplateById(templateId);
  const pptx = new PptxGenJS();

  pptx.layout = "LAYOUT_WIDE"; // 13.333 x 7.5 in (16:9)
  pptx.title = title;
  pptx.author = "SlideForge AI";
  pptx.subject = "AI-Researched Presentation";

  const headingFont =
    customization?.fontFamily && customization.fontFamily !== "Inter"
      ? customization.fontFamily
      : tpl.typography.pptHeadingFont;
  const bodyFont = tpl.typography.pptBodyFont;

  const sourceMap = new Map(sources.map((s) => [s.sourceKey, s]));

  for (let idx = 0; idx < slides.length; idx++) {
    const slideData = slides[idx];
    const colors = resolveSlideColors(templateId, customization, slideData.styleOverrides);
    const bgHex = stripHash(colors.background);
    const surfHex = stripHash(colors.surface);
    const surfAltHex = stripHash(colors.surfaceAlt);
    const textHex = stripHash(colors.textPrimary);
    const mutedHex = stripHash(colors.textSecondary);
    const primaryHex = stripHash(colors.primary);
    const secondaryHex = stripHash(colors.secondary);
    const borderHex = stripHash(colors.border);

    const s = pptx.addSlide();
    s.background = { color: bgHex };

    if (slideData.speakerNotes) {
      s.addNotes(slideData.speakerNotes);
    }

    // Layout: TITLE / MINIMAL_TITLE
    if (slideData.layoutType === "title" || slideData.layoutType === "minimal_title") {
      s.addShape(pptx.ShapeType.rect, {
        x: 0.85,
        y: 2.0,
        w: 0.9,
        h: 0.08,
        fill: { color: primaryHex },
        line: { color: primaryHex },
      });

      s.addText(truncateText(slideData.title, 120), {
        x: 0.85,
        y: 2.25,
        w: 11.6,
        h: 1.6,
        fontFace: headingFont,
        fontSize: 38,
        bold: true,
        color: textHex,
        valign: "top",
      });

      if (slideData.subtitle || slideData.mainContent) {
        s.addText(truncateText(slideData.subtitle || slideData.mainContent, 240), {
          x: 0.85,
          y: 3.95,
          w: 10.8,
          h: 1.2,
          fontFace: bodyFont,
          fontSize: 18,
          color: mutedHex,
          valign: "top",
        });
      }

      s.addText(`SlideForge AI · Research-Backed Presentation`, {
        x: 0.85,
        y: 6.65,
        w: 7.5,
        h: 0.35,
        fontFace: bodyFont,
        fontSize: 11,
        color: mutedHex,
      });

      s.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 7.36,
        w: 13.333,
        h: 0.14,
        fill: { color: primaryHex },
        line: { color: primaryHex },
      });
      continue;
    }

    // Layout: SECTION DIVIDER
    if (slideData.layoutType === "section_divider") {
      s.background = { color: surfAltHex };
      s.addText(`SECTION ${String(slideData.slideNumber).padStart(2, "0")}`, {
        x: 0.95,
        y: 2.1,
        w: 4.0,
        h: 0.4,
        fontFace: headingFont,
        fontSize: 12,
        bold: true,
        color: primaryHex,
      });
      s.addText(truncateText(slideData.title, 110), {
        x: 0.95,
        y: 2.55,
        w: 11.2,
        h: 1.3,
        fontFace: headingFont,
        fontSize: 34,
        bold: true,
        color: textHex,
      });
      if (slideData.subtitle || slideData.mainContent) {
        s.addText(truncateText(slideData.subtitle || slideData.mainContent, 200), {
          x: 0.95,
          y: 3.95,
          w: 10.4,
          h: 0.9,
          fontFace: bodyFont,
          fontSize: 16,
          color: mutedHex,
        });
      }
      continue;
    }

    // Standard Content Slide Header
    s.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 0.45,
      w: 0.5,
      h: 0.06,
      fill: { color: primaryHex },
      line: { color: primaryHex },
    });

    s.addText(truncateText(slideData.title, 100), {
      x: 0.65,
      y: 0.56,
      w: 11.4,
      h: 0.58,
      fontFace: headingFont,
      fontSize: 24,
      bold: true,
      color: textHex,
      valign: "top",
    });

    if (slideData.subtitle || slideData.centralMessage) {
      s.addText(truncateText(slideData.subtitle || slideData.centralMessage || "", 140), {
        x: 0.65,
        y: 1.12,
        w: 11.4,
        h: 0.34,
        fontFace: bodyFont,
        fontSize: 12.5,
        color: mutedHex,
      });
    }

    const contentTop = slideData.subtitle || slideData.centralMessage ? 1.56 : 1.32;
    const contentHeight = 5.25;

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
                heading: isComparison ? "Considerations" : "Practical Implications",
                points: slideData.bulletPoints.slice(Math.ceil(slideData.bulletPoints.length / 2)),
              },
            ];
        cols.forEach((col, cIdx) => {
          const x = cIdx === 0 ? 0.65 : 6.82;
          const accent = cIdx === 0 ? primaryHex : secondaryHex;
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: contentTop,
            w: 5.86,
            h: contentHeight,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addShape(pptx.ShapeType.rect, {
            x,
            y: contentTop,
            w: 5.86,
            h: 0.08,
            fill: { color: accent },
            line: { color: accent },
          });
          s.addText(truncateText(col.heading, 60), {
            x: x + 0.3,
            y: contentTop + 0.25,
            w: 5.26,
            h: 0.45,
            fontFace: headingFont,
            fontSize: 16,
            bold: true,
            color: textHex,
          });
          const bulletRows = col.points.slice(0, 6).map((pt) => ({
            text: truncateText(pt, 150),
            options: { bullet: true, breakLine: true, fontSize: 13, color: mutedHex },
          }));
          s.addText(bulletRows, {
            x: x + 0.3,
            y: contentTop + 0.85,
            w: 5.26,
            h: contentHeight - 1.1,
            fontFace: bodyFont,
            valign: "top",
            paraSpaceAfter: 8,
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
          const x = 0.65 + i * 4.1;
          const accent = i % 2 === 0 ? primaryHex : secondaryHex;
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: contentTop + 0.15,
            w: 3.83,
            h: contentHeight - 0.25,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.25,
            y: contentTop + 0.4,
            w: 0.48,
            h: 0.42,
            rectRadius: 0.06,
            fill: { color: accent },
            line: { color: accent },
          });
          s.addText(`0${i + 1}`, {
            x: x + 0.25,
            y: contentTop + 0.43,
            w: 0.48,
            h: 0.36,
            fontFace: headingFont,
            fontSize: 12,
            bold: true,
            color: "FFFFFF",
            align: "center",
          });
          if (card.metric) {
            s.addText(truncateText(card.metric, 18), {
              x: x + 1.8,
              y: contentTop + 0.42,
              w: 1.78,
              h: 0.4,
              fontFace: headingFont,
              fontSize: 16,
              bold: true,
              color: accent,
              align: "right",
            });
          }
          s.addText(truncateText(card.title, 60), {
            x: x + 0.25,
            y: contentTop + 1.05,
            w: 3.33,
            h: 0.65,
            fontFace: headingFont,
            fontSize: 15,
            bold: true,
            color: textHex,
            valign: "top",
          });
          s.addText(truncateText(card.body, 260), {
            x: x + 0.25,
            y: contentTop + 1.8,
            w: 3.33,
            h: 2.8,
            fontFace: bodyFont,
            fontSize: 12.5,
            color: mutedHex,
            valign: "top",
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
          const diagW = hasBullets ? 7.9 : 12.03;

          renderDiagramShapesToPptx({
            pptx,
            slide: s,
            spec: slideData.diagramSpec,
            boxX: 0.65,
            boxY: contentTop,
            boxW: diagW,
            boxH: contentHeight,
            surfHex,
            textHex,
            mutedHex,
            primaryHex,
            secondaryHex,
            borderHex,
            headingFont,
            bodyFont,
          });

          if (hasBullets) {
            s.addShape(pptx.ShapeType.roundRect, {
              x: 8.78,
              y: contentTop,
              w: 3.9,
              h: contentHeight,
              rectRadius: 0.08,
              fill: { color: surfAltHex },
              line: { color: borderHex, width: 1 },
            });
            s.addText("Key Takeaways", {
              x: 9.0,
              y: contentTop + 0.24,
              w: 3.46,
              h: 0.38,
              fontFace: headingFont,
              fontSize: 14,
              bold: true,
              color: textHex,
            });
            const rows = slideData.bulletPoints.slice(0, 5).map((pt) => ({
              text: truncateText(pt, 140),
              options: { bullet: true, breakLine: true, fontSize: 11.5, color: mutedHex },
            }));
            s.addText(rows, {
              x: 9.0,
              y: contentTop + 0.72,
              w: 3.46,
              h: contentHeight - 0.95,
              fontFace: bodyFont,
              valign: "top",
              paraSpaceAfter: 7,
            });
          }
          break;
        }

        // Infographic fallback cards if no diagramSpec
        const nodes = slideData.bulletPoints.slice(0, 4);
        nodes.forEach((node, i) => {
          const col = i % 2;
          const row = Math.floor(i / 2);
          const x = 0.65 + col * 6.15;
          const y = contentTop + 0.15 + row * 2.45;
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y,
            w: 5.88,
            h: 2.2,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addText(`0${i + 1}`, {
            x: x + 0.25,
            y: y + 0.28,
            w: 0.55,
            h: 0.45,
            fontFace: headingFont,
            fontSize: 13,
            bold: true,
            color: "FFFFFF",
            fill: { color: i % 2 === 0 ? primaryHex : secondaryHex },
            align: "center",
            valign: "middle",
          });
          s.addText(truncateText(node, 200), {
            x: x + 0.95,
            y: y + 0.28,
            w: 4.7,
            h: 1.65,
            fontFace: bodyFont,
            fontSize: 13,
            color: textHex,
            valign: "top",
          });
        });
        break;
      }

      case "timeline": {
        const items = (slideData.timelineItems || []).slice(0, 5);
        const count = Math.max(items.length, 1);
        const trackY = contentTop + 1.3;
        s.addShape(pptx.ShapeType.line, {
          x: 0.9,
          y: trackY,
          w: 11.5,
          h: 0,
          line: { color: primaryHex, width: 2.5 },
        });
        const cardW = (12.03 - (count - 1) * 0.22) / count;
        items.forEach((item, i) => {
          const x = 0.65 + i * (cardW + 0.22);
          s.addShape(pptx.ShapeType.ellipse, {
            x: x + cardW / 2 - 0.14,
            y: trackY - 0.14,
            w: 0.28,
            h: 0.28,
            fill: { color: i % 2 === 0 ? primaryHex : secondaryHex },
            line: { color: bgHex, width: 2 },
          });
          s.addText(truncateText(item.date, 25), {
            x,
            y: contentTop + 0.35,
            w: cardW,
            h: 0.45,
            fontFace: headingFont,
            fontSize: 13,
            bold: true,
            color: primaryHex,
            align: "center",
          });
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: trackY + 0.38,
            w: cardW,
            h: 3.1,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addText(truncateText(item.title, 55), {
            x: x + 0.15,
            y: trackY + 0.55,
            w: cardW - 0.3,
            h: 0.65,
            fontFace: headingFont,
            fontSize: 13,
            bold: true,
            color: textHex,
            valign: "top",
          });
          s.addText(truncateText(item.description, 160), {
            x: x + 0.15,
            y: trackY + 1.25,
            w: cardW - 0.3,
            h: 2.0,
            fontFace: bodyFont,
            fontSize: 11,
            color: mutedHex,
            valign: "top",
          });
        });
        break;
      }

      case "process_diagram": {
        if (slideData.diagramSpec) {
          renderDiagramShapesToPptx({
            pptx,
            slide: s,
            spec: slideData.diagramSpec,
            boxX: 0.65,
            boxY: contentTop,
            boxW: 12.03,
            boxH: contentHeight,
            surfHex,
            textHex,
            mutedHex,
            primaryHex,
            secondaryHex,
            borderHex,
            headingFont,
            bodyFont,
          });
          break;
        }
        const steps = (slideData.processSteps || []).slice(0, 5);
        const count = Math.max(steps.length, 1);
        const cardW = (12.03 - (count - 1) * 0.28) / count;
        steps.forEach((step, i) => {
          const x = 0.65 + i * (cardW + 0.28);
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: contentTop + 0.3,
            w: cardW,
            h: 4.3,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addShape(pptx.ShapeType.roundRect, {
            x: x + 0.2,
            y: contentTop + 0.55,
            w: 0.55,
            h: 0.45,
            rectRadius: 0.06,
            fill: { color: i % 2 === 0 ? primaryHex : secondaryHex },
            line: { color: i % 2 === 0 ? primaryHex : secondaryHex },
          });
          s.addText(`${step.stepNumber || i + 1}`, {
            x: x + 0.2,
            y: contentTop + 0.58,
            w: 0.55,
            h: 0.4,
            fontFace: headingFont,
            fontSize: 14,
            bold: true,
            color: "FFFFFF",
            align: "center",
          });
          s.addText(truncateText(step.title, 60), {
            x: x + 0.2,
            y: contentTop + 1.2,
            w: cardW - 0.4,
            h: 0.75,
            fontFace: headingFont,
            fontSize: 14,
            bold: true,
            color: textHex,
            valign: "top",
          });
          s.addText(truncateText(step.description, 190), {
            x: x + 0.2,
            y: contentTop + 2.05,
            w: cardW - 0.4,
            h: 2.35,
            fontFace: bodyFont,
            fontSize: 11.5,
            color: mutedHex,
            valign: "top",
          });
        });
        break;
      }

      case "statistical_dashboard": {
        const stats = slideData.statistics.slice(0, 4);
        const count = Math.max(stats.length, 1);
        const cardW = (12.03 - (count - 1) * 0.24) / count;
        stats.forEach((st, i) => {
          const x = 0.65 + i * (cardW + 0.24);
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: contentTop + 0.1,
            w: cardW,
            h: 2.3,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addText(truncateText(st.value, 20), {
            x: x + 0.2,
            y: contentTop + 0.35,
            w: cardW - 0.4,
            h: 0.75,
            fontFace: headingFont,
            fontSize: 28,
            bold: true,
            color: i % 2 === 0 ? primaryHex : secondaryHex,
          });
          s.addText(truncateText(st.label, 55), {
            x: x + 0.2,
            y: contentTop + 1.15,
            w: cardW - 0.4,
            h: 0.55,
            fontFace: headingFont,
            fontSize: 12.5,
            bold: true,
            color: textHex,
          });
          if (st.context || st.sourceKey) {
            s.addText(
              truncateText(`${st.context || ""}${st.sourceKey ? ` [${st.sourceKey}]` : ""}`, 80),
              {
                x: x + 0.2,
                y: contentTop + 1.75,
                w: cardW - 0.4,
                h: 0.45,
                fontFace: bodyFont,
                fontSize: 10,
                color: mutedHex,
              }
            );
          }
        });

        if (slideData.bulletPoints.length > 0) {
          s.addShape(pptx.ShapeType.roundRect, {
            x: 0.65,
            y: contentTop + 2.65,
            w: 12.03,
            h: 2.35,
            rectRadius: 0.08,
            fill: { color: surfAltHex },
            line: { color: borderHex, width: 1 },
          });
          const rows = slideData.bulletPoints.slice(0, 4).map((b) => ({
            text: truncateText(b, 160),
            options: { bullet: true, breakLine: true, fontSize: 12.5, color: textHex },
          }));
          s.addText(rows, {
            x: 0.9,
            y: contentTop + 2.85,
            w: 11.5,
            h: 1.95,
            fontFace: bodyFont,
            valign: "top",
            paraSpaceAfter: 6,
          });
        }
        break;
      }

      case "data_visualization":
      case "bar_chart":
      case "line_chart":
      case "pie_chart": {
        const spec = slideData.chartSpec;
        if (spec && spec.labels.length > 0 && spec.datasets.length > 0) {
          const chartType =
            spec.type === "line"
              ? pptx.ChartType.line
              : spec.type === "area"
              ? pptx.ChartType.area
              : spec.type === "pie"
              ? pptx.ChartType.pie
              : spec.type === "doughnut"
              ? pptx.ChartType.doughnut
              : spec.type === "radar"
              ? pptx.ChartType.radar
              : spec.type === "scatter"
              ? pptx.ChartType.scatter
              : pptx.ChartType.bar;

          const chartData =
            chartType === pptx.ChartType.scatter
              ? [
                  {
                    name: "X",
                    values: spec.labels.map((_, i) => i + 1),
                  },
                  ...spec.datasets.map((ds) => ({
                    name: ds.label,
                    values: ds.data,
                  })),
                ]
              : spec.datasets.map((ds) => ({
                  name: ds.label,
                  labels: spec.labels,
                  values: ds.data,
                }));

          s.addShape(pptx.ShapeType.roundRect, {
            x: 0.65,
            y: contentTop,
            w: 7.75,
            h: contentHeight,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });

          s.addChart(chartType, chartData, {
            x: 0.85,
            y: contentTop + 0.2,
            w: 7.35,
            h: contentHeight - 0.4,
            ...(spec.type === "horizontal_bar" ? { barDir: "bar" as const } : {}),
            showTitle: true,
            title: spec.unit ? `${spec.title} (${spec.unit})` : spec.title,
            titleColor: textHex,
            titleFontSize: 13,
            showLegend:
              spec.datasets.length > 1 ||
              chartType === pptx.ChartType.pie ||
              chartType === pptx.ChartType.doughnut,
            legendPos: "b",
            legendColor: mutedHex,
            chartColors: colors.chartPalette.map(stripHash),
            valAxisLabelColor: mutedHex,
            catAxisLabelColor: mutedHex,
            dataLabelColor: textHex,
            showValue: chartType !== pptx.ChartType.line && chartType !== pptx.ChartType.scatter,
          });
        }

        s.addShape(pptx.ShapeType.roundRect, {
          x: 8.65,
          y: contentTop,
          w: 4.03,
          h: contentHeight,
          rectRadius: 0.08,
          fill: { color: surfAltHex },
          line: { color: borderHex, width: 1 },
        });
        s.addText("Key Insights", {
          x: 8.9,
          y: contentTop + 0.25,
          w: 3.5,
          h: 0.4,
          fontFace: headingFont,
          fontSize: 14,
          bold: true,
          color: textHex,
        });
        const insightRows = (slideData.bulletPoints.length
          ? slideData.bulletPoints
          : [slideData.mainContent]
        )
          .filter(Boolean)
          .slice(0, 5)
          .map((pt) => ({
            text: truncateText(pt, 140),
            options: { bullet: true, breakLine: true, fontSize: 12, color: mutedHex },
          }));
        s.addText(insightRows, {
          x: 8.9,
          y: contentTop + 0.78,
          w: 3.53,
          h: contentHeight - 1.0,
          fontFace: bodyFont,
          valign: "top",
          paraSpaceAfter: 8,
        });
        break;
      }

      case "quote": {
        s.addShape(pptx.ShapeType.roundRect, {
          x: 1.2,
          y: contentTop + 0.45,
          w: 10.93,
          h: 3.9,
          rectRadius: 0.1,
          fill: { color: surfHex },
          line: { color: borderHex, width: 1 },
        });
        s.addShape(pptx.ShapeType.rect, {
          x: 1.2,
          y: contentTop + 0.45,
          w: 0.12,
          h: 3.9,
          fill: { color: primaryHex },
          line: { color: primaryHex },
        });
        s.addText(`“${truncateText(slideData.quoteText || slideData.mainContent, 280)}”`, {
          x: 1.75,
          y: contentTop + 0.85,
          w: 9.9,
          h: 2.3,
          fontFace: headingFont,
          fontSize: 22,
          italic: true,
          color: textHex,
          valign: "middle",
        });
        if (slideData.quoteAuthor) {
          s.addText(`— ${slideData.quoteAuthor}`, {
            x: 1.75,
            y: contentTop + 3.4,
            w: 9.9,
            h: 0.45,
            fontFace: bodyFont,
            fontSize: 14,
            bold: true,
            color: primaryHex,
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
        const blocks = [
          { label: "CHALLENGE", body: cs.challenge, color: secondaryHex },
          { label: "SOLUTION", body: cs.solution, color: primaryHex },
          { label: "OUTCOME", body: cs.outcome, color: secondaryHex },
        ];
        s.addText(truncateText(cs.organization, 80), {
          x: 0.65,
          y: contentTop,
          w: 12.0,
          h: 0.42,
          fontFace: headingFont,
          fontSize: 15,
          bold: true,
          color: primaryHex,
        });
        blocks.forEach((b, i) => {
          const x = 0.65 + i * 4.1;
          s.addShape(pptx.ShapeType.roundRect, {
            x,
            y: contentTop + 0.55,
            w: 3.83,
            h: 4.35,
            rectRadius: 0.08,
            fill: { color: surfHex },
            line: { color: borderHex, width: 1 },
          });
          s.addText(b.label, {
            x: x + 0.25,
            y: contentTop + 0.8,
            w: 3.3,
            h: 0.35,
            fontFace: headingFont,
            fontSize: 11,
            bold: true,
            color: b.color,
          });
          s.addText(truncateText(b.body, 320), {
            x: x + 0.25,
            y: contentTop + 1.25,
            w: 3.33,
            h: 3.4,
            fontFace: bodyFont,
            fontSize: 13,
            color: textHex,
            valign: "top",
          });
        });
        break;
      }

      case "references": {
        const refLines = slideData.bulletPoints.slice(0, 10);
        const textItems = refLines.map((line, i) => {
          const src = sources[i];
          return {
            text: `${i + 1}. ${truncateText(line, 180)}`,
            options: {
              breakLine: true,
              fontSize: 10.5,
              color: textHex,
              ...(src?.sourceUrl ? { hyperlink: { url: src.sourceUrl } } : {}),
            },
          };
        });
        s.addShape(pptx.ShapeType.roundRect, {
          x: 0.65,
          y: contentTop,
          w: 12.03,
          h: contentHeight,
          rectRadius: 0.08,
          fill: { color: surfHex },
          line: { color: borderHex, width: 1 },
        });
        s.addText(textItems, {
          x: 0.9,
          y: contentTop + 0.25,
          w: 11.5,
          h: contentHeight - 0.5,
          fontFace: bodyFont,
          valign: "top",
          paraSpaceAfter: 6,
        });
        break;
      }

      case "image_led":
      case "text_image":
      default: {
        const hasImage = Boolean(slideData.imageSuggestion);
        const mediaLeft = slideData.visualArrangement === "media_left";
        const textW = hasImage ? 7.1 : 12.03;
        const textX = hasImage && mediaLeft ? 5.55 : 0.65;
        const imgX = mediaLeft ? 0.65 : 8.05;

        if (slideData.mainContent) {
          s.addText(truncateText(slideData.mainContent, 320), {
            x: textX,
            y: contentTop,
            w: textW,
            h: 1.05,
            fontFace: bodyFont,
            fontSize: 14,
            color: textHex,
            valign: "top",
          });
        }

        const bulletTop = slideData.mainContent ? contentTop + 1.15 : contentTop + 0.1;
        if (slideData.bulletPoints.length > 0) {
          const rows = slideData.bulletPoints.slice(0, 6).map((b) => ({
            text: truncateText(b, 175),
            options: { bullet: true, breakLine: true, fontSize: 13.5, color: mutedHex },
          }));
          s.addText(rows, {
            x: textX,
            y: bulletTop,
            w: textW,
            h: contentHeight - (bulletTop - contentTop),
            fontFace: bodyFont,
            valign: "top",
            paraSpaceAfter: 9,
          });
        }

        if (hasImage && slideData.imageSuggestion) {
          const imgW = 4.63;
          const imgH = 3.85;
          const dataUri = await fetchImageAsDataUri(slideData.imageSuggestion.imageUrl);
          const svgUri =
            !dataUri && slideData.imageSuggestion.svgMarkup
              ? `image/svg+xml;base64,${Buffer.from(slideData.imageSuggestion.svgMarkup, "utf8").toString("base64")}`
              : null;

          s.addShape(pptx.ShapeType.roundRect, {
            x: imgX,
            y: contentTop,
            w: imgW,
            h: imgH,
            rectRadius: 0.08,
            fill: { color: surfAltHex },
            line: { color: borderHex, width: 1 },
          });

          if (dataUri || svgUri) {
            s.addImage({
              data: (dataUri || svgUri)!,
              x: imgX + 0.08,
              y: contentTop + 0.08,
              w: imgW - 0.16,
              h: imgH - 0.16,
              sizing: { type: "contain", w: imgW - 0.16, h: imgH - 0.16 },
            });
          } else {
            s.addText(
              `Visual Suggestion:\n${truncateText(slideData.imageSuggestion.query, 120)}`,
              {
                x: imgX + 0.3,
                y: contentTop + 1.1,
                w: imgW - 0.6,
                h: 1.6,
                fontFace: bodyFont,
                fontSize: 12,
                color: mutedHex,
                align: "center",
                valign: "middle",
              }
            );
          }

          if (slideData.imageSuggestion.caption) {
            s.addText(truncateText(slideData.imageSuggestion.caption, 110), {
              x: imgX,
              y: contentTop + imgH + 0.12,
              w: imgW,
              h: 0.65,
              fontFace: bodyFont,
              fontSize: 10.5,
              italic: true,
              color: mutedHex,
            });
          }
        }
        break;
      }
    }

    const citationLabel = slideData.sourceKeys
      .map((k) => {
        const src = sourceMap.get(k);
        return src ? `[${k}] ${src.publisher}` : `[${k}]`;
      })
      .join(" · ");

    if (citationLabel) {
      s.addText(truncateText(`Sources: ${citationLabel}`, 120), {
        x: 0.65,
        y: 6.98,
        w: 10.0,
        h: 0.3,
        fontFace: bodyFont,
        fontSize: 9.5,
        color: mutedHex,
      });
    }

    s.addText(`${idx + 1} / ${slides.length}`, {
      x: 11.4,
      y: 6.98,
      w: 1.28,
      h: 0.3,
      fontFace: bodyFont,
      fontSize: 10,
      color: mutedHex,
      align: "right",
    });
  }

  const out = await pptx.write({ outputType: "nodebuffer" });
  return Buffer.isBuffer(out) ? out : Buffer.from(out as ArrayBuffer);
}
