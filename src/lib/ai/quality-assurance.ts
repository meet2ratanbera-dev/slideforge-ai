import type {
  PresentationConfigInput,
  QualityIssue,
  QualityReport,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";
import { aiRouter, type RouterContext } from "@/lib/ai/router";
import { QUALITY_REVIEW_SCHEMA, SLIDE_ITEM_SCHEMA } from "@/lib/ai/schemas";
import { scoreSlideLayout, optimizeSlideLayout } from "@/lib/slides/layout-engine";
import { validateAndRepairDiagramSpec } from "@/lib/visuals/diagram-engine";

/**
 * Deterministic technical + structural + visual audit of every slide.
 * Never awards an arbitrary score; deducts based on concrete measurable defects.
 */
export function runDeterministicQualityChecks(params: {
  slides: SlideContent[];
  sources: ResearchSource[];
  config: PresentationConfigInput;
}): {
  visualScore: number;
  technicalScore: number;
  structuralContentScore: number;
  structuralPresentationScore: number;
  issues: QualityIssue[];
} {
  const { slides, sources, config } = params;
  const issues: QualityIssue[] = [];
  const validSourceKeys = new Set(sources.map((s) => s.sourceKey));

  let visualSum = 0;
  let technicalDeductions = 0;
  let contentDeductions = 0;
  let presentationDeductions = 0;

  // Check opening and closing
  if (slides.length === 0) {
    return {
      visualScore: 0,
      technicalScore: 0,
      structuralContentScore: 0,
      structuralPresentationScore: 0,
      issues: [
        {
          slideNumber: 1,
          category: "technical",
          severity: "critical",
          message: "Presentation contains zero slides.",
        },
      ],
    };
  }

  const first = slides[0];
  if (first.layoutType !== "title" && first.layoutType !== "minimal_title") {
    presentationDeductions += 10;
    issues.push({
      slideNumber: 1,
      category: "presentation",
      severity: "warning",
      message: "Opening slide should use a title or minimal_title layout.",
    });
  }

  if (config.customization.includeReferencesSlide) {
    const last = slides[slides.length - 1];
    if (last.layoutType !== "references") {
      presentationDeductions += 8;
      issues.push({
        slideNumber: last.slideNumber,
        category: "presentation",
        severity: "warning",
        message: "Final slide is missing the References layout.",
      });
    }
  }

  // Track repeated titles or excessive consecutive identical layouts
  const seenTitles = new Set<string>();
  let consecutiveSameLayout = 0;

  slides.forEach((slide, idx) => {
    const layoutScore = scoreSlideLayout(slide, config.templateId);
    visualSum += layoutScore.overall;

    for (const w of layoutScore.warnings) {
      issues.push({
        slideNumber: slide.slideNumber,
        category: "visual",
        severity: layoutScore.overall < 68 ? "critical" : "warning",
        message: w,
      });
    }

    // Duplicate title check
    const normTitle = slide.title.trim().toLowerCase();
    if (seenTitles.has(normTitle)) {
      contentDeductions += 8;
      issues.push({
        slideNumber: slide.slideNumber,
        category: "content",
        severity: "warning",
        message: `Duplicate slide title "${slide.title}".`,
      });
    }
    seenTitles.add(normTitle);

    // Consecutive layout variety check
    if (idx > 0 && slides[idx - 1].layoutType === slide.layoutType && slide.layoutType !== "references") {
      consecutiveSameLayout++;
      if (consecutiveSameLayout >= 2) {
        presentationDeductions += 6;
        issues.push({
          slideNumber: slide.slideNumber,
          category: "presentation",
          severity: "info",
          message: `Layout "${slide.layoutType}" repeated consecutively.`,
        });
      }
    } else {
      consecutiveSameLayout = 0;
    }

    // Source verification check
    const invalidKeys = slide.sourceKeys.filter((k) => !validSourceKeys.has(k));
    if (invalidKeys.length > 0) {
      contentDeductions += 10;
      issues.push({
        slideNumber: slide.slideNumber,
        category: "content",
        severity: "critical",
        message: `Unverified source keys referenced: ${invalidKeys.join(", ")}.`,
      });
    }

    // Technical check: diagrams & charts
    if (slide.diagramSpec) {
      if (!slide.diagramSpec.svg || !slide.diagramSpec.svg.includes("<svg")) {
        technicalDeductions += 12;
        issues.push({
          slideNumber: slide.slideNumber,
          category: "technical",
          severity: "critical",
          message: "Diagram SVG failed to render.",
        });
      }
    }

    if (slide.chartSpec) {
      const hasData =
        slide.chartSpec.labels.length > 0 &&
        slide.chartSpec.datasets.some((ds) => ds.data.length === slide.chartSpec!.labels.length);
      if (!hasData) {
        technicalDeductions += 10;
        issues.push({
          slideNumber: slide.slideNumber,
          category: "technical",
          severity: "critical",
          message: "Chart dataset length mismatches chart labels.",
        });
      }
    }

    // Check empty non-title content
    if (
      slide.layoutType !== "title" &&
      slide.layoutType !== "minimal_title" &&
      slide.layoutType !== "section_divider" &&
      slide.layoutType !== "references" &&
      !slide.mainContent &&
      slide.bulletPoints.length === 0 &&
      !slide.diagramSpec &&
      !slide.chartSpec &&
      !slide.timelineItems?.length &&
      !slide.processSteps?.length &&
      !slide.statistics.length
    ) {
      contentDeductions += 15;
      issues.push({
        slideNumber: slide.slideNumber,
        category: "content",
        severity: "critical",
        message: "Slide has no substantive text or visual content.",
      });
    }
  });

  const visualScore = Math.max(25, Math.min(98, Math.round(visualSum / slides.length)));
  const technicalScore = Math.max(30, 96 - technicalDeductions);
  const structuralContentScore = Math.max(30, 94 - contentDeductions);
  const structuralPresentationScore = Math.max(30, 94 - presentationDeductions);

  return {
    visualScore,
    technicalScore,
    structuralContentScore,
    structuralPresentationScore,
    issues,
  };
}

/**
 * Runs multi-stage Quality Assurance (deterministic + AI quality_review model)
 * and automatically repairs slides with critical defects up to `maxRetries`.
 */
export async function runQualityAssuranceAndRepair(params: {
  slides: SlideContent[];
  sources: ResearchSource[];
  config: PresentationConfigInput;
  minScore?: number;
  maxRetries?: number;
  routerCtx?: RouterContext;
}): Promise<{ slides: SlideContent[]; report: QualityReport }> {
  const minScore = params.minScore ?? 72;
  const maxRetries = params.maxRetries ?? 1;
  let workingSlides = [...params.slides];
  const repairedNumbers = new Set<number>();

  // Deterministic repair pass first (repair invalid diagrams, missing layouts, invalid sourceKeys)
  const validKeys = new Set(params.sources.map((s) => s.sourceKey));
  workingSlides = workingSlides.map((s, idx) => {
    const cleanedKeys = s.sourceKeys.filter((k) => validKeys.has(k));
    const repairedDiagram = s.diagramSpec
      ? validateAndRepairDiagramSpec(s.diagramSpec)
      : undefined;
    const prevLayout = idx > 0 ? workingSlides[idx - 1].layoutType : undefined;
    return optimizeSlideLayout(
      {
        ...s,
        sourceKeys: cleanedKeys,
        diagramSpec: repairedDiagram,
      },
      params.config.templateId,
      prevLayout
    );
  });

  let det = runDeterministicQualityChecks({
    slides: workingSlides,
    sources: params.sources,
    config: params.config,
  });

  let aiContentScore = det.structuralContentScore;
  let aiFlowScore = det.structuralPresentationScore;
  const aiIssues: QualityIssue[] = [];

  try {
    const review = await aiRouter.generateJSON<{
      contentScore: number;
      presentationFlowScore: number;
      issues: QualityIssue[];
    }>(
      "quality_review",
      {
        systemInstruction: `You are SlideForge AI's Principal Presentation Quality Auditor.
Evaluate the complete deck objectively. Do NOT inflate scores — score honestly (typically 65-94 based on actual clarity, depth, accuracy, non-repetition, and narrative flow).
Check:
- Are explanations accurate, technically sound, and free of repetition?
- Are claims grounded in the provided sources?
- Is the storyline progression logical?
- Identify specific slides needing repair if any.`,
        prompt: `Topic: ${params.config.topic}
Type: ${params.config.presentationType} | Audience: ${params.config.customization.audienceLevel}
Slides Summary:
${JSON.stringify(
  workingSlides.map((s) => ({
    slideNumber: s.slideNumber,
    title: s.title,
    layoutType: s.layoutType,
    mainContent: s.mainContent.slice(0, 220),
    bulletPoints: s.bulletPoints.slice(0, 5),
    hasDiagram: Boolean(s.diagramSpec),
    hasChart: Boolean(s.chartSpec),
    sourceKeys: s.sourceKeys,
  })),
  null,
  2
)}`,
        schema: QUALITY_REVIEW_SCHEMA,
        thinkingLevel: "medium",
      },
      params.routerCtx
    );

    aiContentScore = Math.min(
      det.structuralContentScore,
      Math.max(40, Math.min(98, review.data.contentScore || det.structuralContentScore))
    );
    aiFlowScore = Math.min(
      det.structuralPresentationScore,
      Math.max(40, Math.min(98, review.data.presentationFlowScore || det.structuralPresentationScore))
    );
    if (Array.isArray(review.data.issues)) {
      aiIssues.push(...review.data.issues);
    }
  } catch {
    // Deterministic checks remain active even if AI reviewer hits transient unavailability
  }

  // Repair loop for critical slide issues
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const combinedIssues = [...det.issues, ...aiIssues];
    const criticalSlides = Array.from(
      new Set(
        combinedIssues
          .filter((iss) => iss.severity === "critical" && iss.slideNumber > 1)
          .map((iss) => iss.slideNumber)
      )
    ).slice(0, 3);

    if (criticalSlides.length === 0) break;

    for (const slideNum of criticalSlides) {
      const idx = workingSlides.findIndex((s) => s.slideNumber === slideNum);
      if (idx === -1) continue;
      const target = workingSlides[idx];
      if (target.layoutType === "references") continue;

      const slideIssues = combinedIssues
        .filter((i) => i.slideNumber === slideNum)
        .map((i) => i.message)
        .join("; ");

      try {
        const repairedRes = await aiRouter.generateJSON<SlideContent>(
          "content_generation",
          {
            systemInstruction: `Repair this slide to resolve quality issues while keeping factual grounding strictly tied to verified sources. Language: ${params.config.customization.language}.`,
            prompt: `Issues to fix: ${slideIssues}
Current Slide:
${JSON.stringify(target, null, 2)}
Available Sources: ${JSON.stringify(
              params.sources.map((s) => ({
                sourceKey: s.sourceKey,
                title: s.sourceTitle,
                info: s.relevantInformation.slice(0, 400),
              }))
            )}`,
            schema: SLIDE_ITEM_SCHEMA,
            thinkingLevel: "low",
          },
          params.routerCtx
        );

        const merged = optimizeSlideLayout(
          {
            ...target,
            ...repairedRes.data,
            slideNumber: target.slideNumber,
            id: target.id,
            diagramSpec: target.diagramSpec,
            imageSuggestion: target.imageSuggestion,
            sourceKeys: (repairedRes.data.sourceKeys || target.sourceKeys).filter((k) =>
              validKeys.has(k)
            ),
          },
          params.config.templateId
        );
        workingSlides[idx] = merged;
        repairedNumbers.add(slideNum);
      } catch {
        // Keep deterministic optimization if AI repair fails
      }
    }

    det = runDeterministicQualityChecks({
      slides: workingSlides,
      sources: params.sources,
      config: params.config,
    });
  }

  const allIssues = [...det.issues, ...aiIssues].map((iss) => ({
    ...iss,
    autoRepaired: repairedNumbers.has(iss.slideNumber),
  }));

  const overallScore = Math.round(
    aiContentScore * 0.3 +
      det.visualScore * 0.25 +
      aiFlowScore * 0.25 +
      det.technicalScore * 0.2
  );

  const report: QualityReport = {
    overallScore,
    passed: overallScore >= minScore,
    categoryScores: {
      content: aiContentScore,
      visual: det.visualScore,
      presentation: aiFlowScore,
      technical: det.technicalScore,
    },
    issues: allIssues,
    repairedSlideNumbers: Array.from(repairedNumbers),
    evaluatedAt: new Date().toISOString(),
  };

  return { slides: workingSlides, report };
}
