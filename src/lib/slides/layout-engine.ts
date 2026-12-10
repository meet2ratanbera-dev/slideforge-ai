import type {
  LayoutScoreBreakdown,
  SlideContent,
  SlideLayoutType,
} from "@/types/presentation";
import { resolveSlideColors } from "@/lib/slides/templates";

function hexLuminance(hex: string): number {
  const clean = (hex || "#FFFFFF").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean;
  const r = parseInt(full.slice(0, 2) || "ff", 16) / 255;
  const g = parseInt(full.slice(2, 4) || "ff", 16) / 255;
  const b = parseInt(full.slice(4, 6) || "ff", 16) / 255;
  const conv = (c: number) => (c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * conv(r) + 0.7152 * conv(g) + 0.0722 * conv(b);
}

function contrastRatio(hex1: string, hex2: string): number {
  const l1 = hexLuminance(hex1);
  const l2 = hexLuminance(hex2);
  const bright = Math.max(l1, l2);
  const dark = Math.min(l1, l2);
  return (bright + 0.05) / (dark + 0.05);
}

/**
 * Evaluates a slide's layout across 7 editorial design dimensions:
 * visualBalance, readability, contentDensity, diagramVisibility,
 * alignment, whitespace, and colorContrast.
 */
export function scoreSlideLayout(
  slide: SlideContent,
  templateId: string
): LayoutScoreBreakdown {
  const colors = resolveSlideColors(templateId, undefined, slide.styleOverrides);
  const warnings: string[] = [];

  // 1. Color contrast (WCAG AA >= 4.5)
  const ratio = contrastRatio(colors.background, colors.textPrimary);
  let colorContrast = 95;
  if (ratio < 3.0) {
    colorContrast = 40;
    warnings.push("Low foreground/background contrast ratio.");
  } else if (ratio < 4.5) {
    colorContrast = 72;
    warnings.push("Contrast ratio below WCAG AA 4.5:1.");
  }

  // 2. Content density & readability
  const bulletChars = slide.bulletPoints.reduce((acc, b) => acc + b.length, 0);
  const totalWords =
    `${slide.title} ${slide.mainContent} ${slide.bulletPoints.join(" ")}`.trim().split(/\s+/)
      .filter(Boolean).length;

  let contentDensity = 92;
  let readability = 92;
  let whitespace = 90;

  if (
    slide.layoutType !== "title" &&
    slide.layoutType !== "minimal_title" &&
    slide.layoutType !== "section_divider" &&
    slide.layoutType !== "quote" &&
    slide.layoutType !== "references"
  ) {
    if (totalWords > 155 || bulletChars > 650) {
      contentDensity = 54;
      whitespace = 52;
      readability = 62;
      warnings.push("Slide text exceeds recommended presentation density.");
    } else if (totalWords > 115) {
      contentDensity = 76;
      whitespace = 74;
    } else if (totalWords < 12 && !slide.diagramSpec && !slide.chartSpec && !slide.statistics.length) {
      contentDensity = 58;
      warnings.push("Slide content is sparse without supporting visual.");
    }
  }

  // 3. Diagram / Chart / Visual match
  let diagramVisibility = 88;
  let visualBalance = 88;
  const isChartLayout =
    slide.layoutType === "bar_chart" ||
    slide.layoutType === "line_chart" ||
    slide.layoutType === "pie_chart" ||
    slide.layoutType === "data_visualization";

  if (isChartLayout && (!slide.chartSpec || slide.chartSpec.labels.length === 0)) {
    diagramVisibility = 30;
    visualBalance = 45;
    warnings.push("Chart layout is missing chartSpec data.");
  }

  if (
    (slide.layoutType === "architecture_diagram" || slide.layoutType === "technical_diagram") &&
    !slide.diagramSpec
  ) {
    diagramVisibility = 42;
    visualBalance = 55;
    warnings.push("Diagram layout lacks a rendered DiagramSpec.");
  }

  if (slide.layoutType === "timeline" && (!slide.timelineItems || slide.timelineItems.length < 2)) {
    visualBalance = 50;
    warnings.push("Timeline layout lacks timelineItems.");
  }

  if (
    slide.layoutType === "process_diagram" &&
    (!slide.processSteps || slide.processSteps.length < 2) &&
    !slide.diagramSpec
  ) {
    visualBalance = 52;
    warnings.push("Process layout lacks processSteps or diagramSpec.");
  }

  if (
    slide.layoutType === "statistical_dashboard" &&
    slide.statistics.length === 0
  ) {
    visualBalance = 52;
    warnings.push("Statistical dashboard lacks KPI statistics.");
  }

  // 4. Alignment check (title length + card counts)
  let alignment = 92;
  if (slide.title.length > 95) {
    alignment = 70;
    readability = Math.min(readability, 74);
    warnings.push("Slide title is too long and may wrap onto 3+ lines.");
  }

  const overall = Math.round(
    visualBalance * 0.18 +
      readability * 0.18 +
      contentDensity * 0.16 +
      diagramVisibility * 0.16 +
      alignment * 0.1 +
      whitespace * 0.12 +
      colorContrast * 0.1
  );

  return {
    overall,
    visualBalance,
    readability,
    contentDensity,
    diagramVisibility,
    alignment,
    whitespace,
    colorContrast,
    warnings,
  };
}

/**
 * Automatically selects an improved layout when the current layout has a poor score
 * or structural mismatch with the slide's actual payload.
 */
export function optimizeSlideLayout(
  slide: SlideContent,
  templateId: string,
  previousLayout?: SlideLayoutType
): SlideContent {
  const initialScore = scoreSlideLayout(slide, templateId);
  let nextLayout = slide.layoutType;

  // Repair structural mismatches deterministically
  const isChartLayout =
    nextLayout === "bar_chart" ||
    nextLayout === "line_chart" ||
    nextLayout === "pie_chart" ||
    nextLayout === "data_visualization";

  if (isChartLayout && !slide.chartSpec) {
    if (slide.diagramSpec) nextLayout = "technical_diagram";
    else if (slide.statistics.length >= 2) nextLayout = "statistical_dashboard";
    else if (slide.bulletPoints.length >= 3) nextLayout = "three_column_cards";
    else nextLayout = "infographic";
  } else if (nextLayout === "timeline" && (!slide.timelineItems || slide.timelineItems.length < 2)) {
    nextLayout = slide.diagramSpec ? "technical_diagram" : "process_diagram";
  } else if (
    nextLayout === "statistical_dashboard" &&
    slide.statistics.length === 0
  ) {
    nextLayout = slide.diagramSpec ? "architecture_diagram" : "two_column";
  } else if (
    (nextLayout === "architecture_diagram" || nextLayout === "technical_diagram") &&
    !slide.diagramSpec &&
    slide.processSteps &&
    slide.processSteps.length >= 2
  ) {
    nextLayout = "process_diagram";
  }

  // Upgrade text-only slides when they have cards or diagrams or high density
  if (
    (nextLayout === "text_image" || nextLayout === "introduction") &&
    !slide.imageSuggestion?.imageUrl &&
    !slide.imageSuggestion?.svgMarkup
  ) {
    if (slide.diagramSpec) {
      nextLayout = "technical_diagram";
    } else if (slide.cards && slide.cards.length >= 3) {
      nextLayout = "three_column_cards";
    } else if (slide.bulletPoints.length >= 4 && nextLayout !== previousLayout) {
      nextLayout = "two_column";
    }
  }

  // Avoid identical consecutive layouts for content slides
  if (
    previousLayout &&
    nextLayout === previousLayout &&
    nextLayout !== "references" &&
    nextLayout !== "title" &&
    nextLayout !== "minimal_title"
  ) {
    if (slide.diagramSpec) nextLayout = "technical_diagram";
    else if (slide.bulletPoints.length >= 3 && nextLayout === "two_column") nextLayout = "three_column_cards";
    else if (nextLayout === "text_image") nextLayout = "two_column";
  }

  const updated: SlideContent = {
    ...slide,
    layoutType: nextLayout,
  };
  const finalScore = scoreSlideLayout(updated, templateId);
  return {
    ...updated,
    layoutScore: finalScore.overall >= initialScore.overall ? finalScore : initialScore,
  };
}
