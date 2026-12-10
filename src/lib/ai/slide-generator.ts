import type {
  AIProviderExecutionRecord,
  DiagramCategory,
  DiagramEngineType,
  GenerationMetadata,
  PresentationConfigInput,
  PresentationOutline,
  QualityReport,
  ResearchProgressEvent,
  ResearchSource,
  SlideContent,
  SlideLayoutType,
} from "@/types/presentation";
import { aiRouter, type RouterContext } from "@/lib/ai/router";
import { getSystemGovernanceSettings } from "@/lib/ai/registry";
import { FULL_DECK_SCHEMA, SLIDE_ITEM_SCHEMA } from "@/lib/ai/schemas";
import { formatSourceCitation } from "@/lib/research/citations";
import {
  generateVisualDiagramForSlide,
  inferDiagramCategoryForSlide,
} from "@/lib/visuals/visual-intelligence";
import { resolveSlideVisualAsset } from "@/lib/visuals/image-engine";
import { optimizeSlideLayout } from "@/lib/slides/layout-engine";
import { resolveSlideColors } from "@/lib/slides/templates";
import { runQualityAssuranceAndRepair } from "@/lib/ai/quality-assurance";

export interface FullDeckGenerationResult {
  slides: SlideContent[];
  qualityReport: QualityReport;
  metadata: GenerationMetadata;
}

export async function generateFullDeckFromOutline(params: {
  config: PresentationConfigInput;
  outline: PresentationOutline;
  sources: ResearchSource[];
  userId?: string;
  onProgress?: (event: ResearchProgressEvent) => void;
}): Promise<SlideContent[]> {
  const res = await generateFullDeckWithReport(params);
  return res.slides;
}

export async function generateFullDeckWithReport(params: {
  config: PresentationConfigInput;
  outline: PresentationOutline;
  sources: ResearchSource[];
  userId?: string;
  onProgress?: (event: ResearchProgressEvent) => void;
}): Promise<FullDeckGenerationResult> {
  const startTime = Date.now();
  const { config, outline, sources, userId, onProgress } = params;
  const governance = await getSystemGovernanceSettings();
  const executionLog: AIProviderExecutionRecord[] = [];
  const warnings: string[] = [];

  const routerCtx: RouterContext = {
    userId,
    executionLog,
    onFallback: (notice) => {
      warnings.push(notice);
      onProgress?.({
        stage: "writing_slides",
        stepNumber: "04",
        label: "Writing slide content",
        detail: notice,
        status: "active",
        fallbackNotice: notice,
      });
    },
  };

  const validSourceKeys = new Set(sources.map((s) => s.sourceKey));
  const sourceContext = sources
    .map(
      (s) =>
        `[${s.sourceKey}] ${s.sourceTitle} | ${s.publisher} | Date: ${s.publicationDate || "n.d."} | URL: ${s.sourceUrl}
Summary: ${s.relevantInformation}
Verified Claims: ${JSON.stringify(s.verifiedClaims)}`
    )
    .join("\n\n");

  const nonRefOutlineSlides = outline.slides.filter((s) => s.layoutType !== "references");
  const totalSlides = outline.slides.length;

  // ============================================================================
  // STAGE 4: SLIDE-BY-SLIDE CONTENT DEVELOPMENT (Batched for high fidelity)
  // ============================================================================
  onProgress?.({
    stage: "writing_slides",
    stepNumber: "04",
    label: "Writing slide content",
    detail: `Developing ${totalSlides} slides with structured explanations, examples, and grounded citations.`,
    status: "active",
    slidesCompleted: 0,
    totalSlides,
    sourcesFound: sources.length,
  });

  const BATCH_SIZE = 6;
  const rawSlidesByNumber = new Map<number, SlideContent>();
  let generatorModelKey: string | undefined;

  for (let start = 0; start < nonRefOutlineSlides.length; start += BATCH_SIZE) {
    const batch = nonRefOutlineSlides.slice(start, start + BATCH_SIZE);

    const batchRes = await aiRouter.generateJSON<{ slides: SlideContent[] }>(
      "content_generation",
      {
        systemInstruction: `You are SlideForge AI's Senior Presentation Author & Domain Analyst.
Develop rich, technically accurate, scannable slide JSON objects in ${config.customization.language}.
STRICT RULES:
1. Return EXACTLY ${batch.length} slides matching the exact slideNumbers and titles in this batch.
2. Each slide communicates ONE clear centralMessage with supporting explanation, concrete details, and real-world examples.
3. NEVER fabricate statistics, papers, authors, survey results, or citations. Every quantitative value and chart dataset MUST come directly from the verified sources or uploaded document. If numerical data is unavailable for a chart layout, switch to an explanatory/diagram layout ("architecture_diagram", "technical_diagram", "infographic", or "two_column") instead of inventing numbers.
4. Avoid generic fluff, repeated definitions, or bloated paragraphs. Respect content density "${config.customization.contentDensity}".
5. Populate layout-specific fields completely:
   - timeline -> timelineItems (3-5 milestones with dates)
   - process_diagram -> processSteps (3-5 sequential steps)
   - two_column / two_column_comparison -> comparisonColumns (2 columns with 3-4 points each)
   - three_column_cards -> cards (3 structured cards with title, body, optional metric)
   - bar_chart / line_chart / pie_chart / data_visualization -> chartSpec (type, title, unit, xAxisLabel, yAxisLabel, labels, datasets)
   - statistical_dashboard -> 3-4 statistics cards
   - quote -> quoteText and quoteAuthor
   - case_study -> caseStudy (organization, challenge, solution, outcome)
   - text_image / image_led / infographic -> imageSuggestion (descriptive context query + caption)
6. Include speakerNotes (${config.customization.includeSpeakerNotes ? "2-4 natural presenter sentences" : "empty string"}).
7. Only cite sourceKeys from [${sources.map((s) => s.sourceKey).join(", ")}].`,
        prompt: `Presentation Title: ${outline.title}
Subtitle: ${outline.subtitle}
Type: ${config.presentationType}
Audience: ${config.customization.audienceLevel}
Topic Analysis: ${JSON.stringify(outline.topicAnalysis || {})}
Storyline Arc: ${outline.storyline?.narrativeArc || outline.executiveSummary}

Slides to Generate in This Batch:
${JSON.stringify(batch, null, 2)}

Verified Key Statistics:
${JSON.stringify(outline.keyStatistics, null, 2)}

Verified Sources:
${sourceContext || "No external web sources."}

Uploaded Document Context:
${config.uploadedDocumentText ? config.uploadedDocumentText.slice(0, 5000) : "None"}`,
        schema: FULL_DECK_SCHEMA,
        thinkingLevel: "medium",
      },
      routerCtx
    );

    generatorModelKey = `${batchRes.provider}:${batchRes.modelId}`;
    for (const s of batchRes.data.slides || []) {
      rawSlidesByNumber.set(s.slideNumber, s);
    }

    onProgress?.({
      stage: "writing_slides",
      stepNumber: "04",
      label: "Writing slide content",
      detail: `Authored ${Math.min(start + batch.length, nonRefOutlineSlides.length)} of ${totalSlides} slides via ${batchRes.provider}/${batchRes.modelId}.`,
      status: "active",
      slidesCompleted: Math.min(start + batch.length, nonRefOutlineSlides.length),
      totalSlides,
      providerUsed: batchRes.provider,
      modelUsed: batchRes.modelId,
    });
  }

  let slides: SlideContent[] = outline.slides.map((outlineSlide, index) => {
    if (outlineSlide.layoutType === "references") {
      const formattedRefs = sources.map((src) =>
        formatSourceCitation(src, config.customization.citationStyle)
      );
      return {
        slideNumber: outlineSlide.slideNumber,
        title: outlineSlide.title || "References & Verified Sources",
        subtitle: `${sources.length} verified sources · ${config.customization.citationStyle} format`,
        mainContent:
          sources.length > 0
            ? "All factual claims and statistics in this presentation are grounded in the verified sources below."
            : "No external web references were attached to this presentation.",
        bulletPoints: formattedRefs,
        statistics: [],
        layoutType: "references",
        sourceKeys: sources.map((s) => s.sourceKey),
        speakerNotes: config.customization.includeSpeakerNotes
          ? "Here are the verified primary sources and institutional reports referenced throughout this deck."
          : "",
      };
    }

    const generated = rawSlidesByNumber.get(outlineSlide.slideNumber);
    const filteredKeys = (generated?.sourceKeys || outlineSlide.sourceKeys || []).filter((k) =>
      validSourceKeys.has(k)
    );

    const baseSlide: SlideContent = {
      slideNumber: outlineSlide.slideNumber,
      title: generated?.title || outlineSlide.title,
      subtitle: generated?.subtitle || (index === 0 ? outline.subtitle : undefined),
      sectionLabel: generated?.sectionLabel,
      centralMessage: generated?.centralMessage || outlineSlide.centralMessage,
      mainContent: generated?.mainContent || "",
      bulletPoints: generated?.bulletPoints?.length
        ? generated.bulletPoints
        : outlineSlide.keyPoints,
      statistics: generated?.statistics || [],
      imageSuggestion:
        config.customization.imageUsage === "none" ? undefined : generated?.imageSuggestion,
      chartSpec: sanitizeChartSpec(generated?.chartSpec),
      timelineItems: generated?.timelineItems,
      processSteps: generated?.processSteps,
      comparisonColumns: generated?.comparisonColumns,
      cards: generated?.cards,
      quoteText: generated?.quoteText,
      quoteAuthor: generated?.quoteAuthor,
      caseStudy: generated?.caseStudy,
      layoutType: generated?.layoutType || outlineSlide.layoutType,
      sourceKeys: filteredKeys,
      speakerNotes: config.customization.includeSpeakerNotes
        ? generated?.speakerNotes || ""
        : "",
    };

    return ensureLayoutIntegrity(baseSlide);
  });

  onProgress?.({
    stage: "writing_slides",
    stepNumber: "04",
    label: "Writing slide content",
    detail: `Completed structured content for all ${slides.length} slides.`,
    status: "completed",
    slidesCompleted: slides.length,
    totalSlides,
  });

  // ============================================================================
  // STAGE 5: PLANNING DIAGRAMS AND VISUALS
  // ============================================================================
  onProgress?.({
    stage: "planning_visuals",
    stepNumber: "05",
    label: "Planning diagrams and visuals",
    detail: "Visual Intelligence Engine inspecting slides for diagrams, charts, and technical illustrations.",
    status: "active",
    slidesCompleted: slides.length,
    totalSlides,
  });

  const diagramTargets: { index: number; category: DiagramCategory; engine?: DiagramEngineType }[] = [];
  const imageTargets: number[] = [];

  slides.forEach((s, idx) => {
    if (s.layoutType === "title" || s.layoutType === "minimal_title" || s.layoutType === "references" || s.layoutType === "section_divider") {
      return;
    }
    const outlineMeta = outline.slides.find((o) => o.slideNumber === s.slideNumber);
    const inferred = inferDiagramCategoryForSlide(s);
    if (inferred) {
      diagramTargets.push({
        index: idx,
        category: inferred,
        engine: outlineMeta?.recommendedDiagramEngine,
      });
    } else if (
      config.customization.imageUsage !== "none" &&
      (s.layoutType === "text_image" || s.layoutType === "image_led") &&
      s.imageSuggestion
    ) {
      imageTargets.push(idx);
    }
  });

  onProgress?.({
    stage: "planning_visuals",
    stepNumber: "05",
    label: "Planning diagrams and visuals",
    detail: `Planned ${diagramTargets.length} explanatory diagrams and ${imageTargets.length} contextual visual assets.`,
    status: "completed",
    slidesCompleted: slides.length,
    totalSlides,
  });

  // ============================================================================
  // STAGE 6: GENERATING DIAGRAMS & RESOLVING VISUAL ASSETS
  // ============================================================================
  onProgress?.({
    stage: "generating_diagrams",
    stepNumber: "06",
    label: "Generating diagrams",
    detail: `Rendering ${diagramTargets.length} diagrams (Mermaid, D2, Excalidraw, Custom SVG) and resolving visuals.`,
    status: "active",
    diagramsGenerated: 0,
    totalSlides,
  });

  let diagramsGenerated = 0;
  let imagesResolved = 0;

  await Promise.all(
    diagramTargets.map(async ({ index, category, engine }) => {
      const diag = await generateVisualDiagramForSlide({
        slide: slides[index],
        config,
        forcedCategory: category,
        forcedEngine: engine,
        routerCtx,
      });
      if (diag) {
        slides[index] = {
          ...slides[index],
          diagramSpec: diag,
        };
        diagramsGenerated++;
      }
    })
  );

  const isTechnicalDeck =
    config.presentationType === "Academic" ||
    config.presentationType === "Research" ||
    config.customization.audienceLevel === "Technical" ||
    config.customization.audienceLevel === "Academic";

  await Promise.all(
    imageTargets.map(async (index) => {
      const sl = slides[index];
      if (!sl.imageSuggestion) return;
      const colors = resolveSlideColors(config.templateId, config.customization, sl.styleOverrides);
      const resolved = await resolveSlideVisualAsset({
        query: sl.imageSuggestion.query || sl.title,
        title: sl.title,
        caption: sl.imageSuggestion.caption,
        isTechnical: isTechnicalDeck,
        primaryColor: colors.primary,
        secondaryColor: colors.secondary,
        surfaceColor: colors.surface,
        textColor: colors.textPrimary,
      });
      slides[index] = {
        ...sl,
        imageSuggestion: {
          ...sl.imageSuggestion,
          imageUrl: resolved.imageUrl,
          svgMarkup: resolved.svgMarkup,
          altText: resolved.altText,
          provider: resolved.provider,
          attribution: resolved.attribution,
          attributionUrl: resolved.attributionUrl,
          aspectRatio: resolved.aspectRatio,
        },
      };
      imagesResolved++;
    })
  );

  onProgress?.({
    stage: "generating_diagrams",
    stepNumber: "06",
    label: "Generating diagrams",
    detail: `Rendered ${diagramsGenerated} validated diagrams and ${imagesResolved} contextual visual assets.`,
    status: "completed",
    diagramsGenerated,
    totalSlides,
  });

  // ============================================================================
  // STAGE 7: DESIGNING SLIDES & LAYOUT SCORING
  // ============================================================================
  onProgress?.({
    stage: "designing_slides",
    stepNumber: "07",
    label: "Designing slides",
    detail: `Scoring visual balance, readability, whitespace, and contrast across ${slides.length} slides.`,
    status: "active",
    slidesCompleted: slides.length,
    totalSlides,
    diagramsGenerated,
  });

  slides = slides.map((s, idx) =>
    optimizeSlideLayout(s, config.templateId, idx > 0 ? slides[idx - 1].layoutType : undefined)
  );

  onProgress?.({
    stage: "designing_slides",
    stepNumber: "07",
    label: "Designing slides",
    detail: `Applied "${config.templateId}" design system and optimized layout scores.`,
    status: "completed",
    slidesCompleted: slides.length,
    totalSlides,
    diagramsGenerated,
  });

  // ============================================================================
  // STAGE 8: MULTI-STAGE QUALITY ASSURANCE & AUTO-REPAIR
  // ============================================================================
  onProgress?.({
    stage: "quality_assurance",
    stepNumber: "08",
    label: "Checking presentation quality",
    detail: "Auditing content accuracy, source citations, visual balance, and technical renderability.",
    status: "active",
    slidesCompleted: slides.length,
    totalSlides,
    diagramsGenerated,
  });

  const qa = await runQualityAssuranceAndRepair({
    slides,
    sources,
    config,
    minScore: governance.minimumQualityScore,
    maxRetries: governance.maxQualityRetries,
    routerCtx: {
      ...routerCtx,
      avoidModelKey: generatorModelKey,
    },
  });

  slides = qa.slides;

  onProgress?.({
    stage: "quality_assurance",
    stepNumber: "08",
    label: "Checking presentation quality",
    detail: `Quality Score: ${qa.report.overallScore}/100 (Content ${qa.report.categoryScores.content}, Visual ${qa.report.categoryScores.visual}, Flow ${qa.report.categoryScores.presentation}, Technical ${qa.report.categoryScores.technical}).`,
    status: "completed",
    qualityScore: qa.report.overallScore,
    diagramsGenerated,
    slidesCompleted: slides.length,
    totalSlides,
  });

  const chartsGenerated = slides.filter((s) => Boolean(s.chartSpec)).length;

  const metadata: GenerationMetadata = {
    modelsUsed: executionLog,
    fallbacksTriggered: executionLog.filter((m) => m.wasFallback).length,
    researchSourceCount: sources.length,
    diagramsGenerated,
    chartsGenerated,
    imagesResolved,
    durationMs: Date.now() - startTime,
    warnings,
  };

  return {
    slides,
    qualityReport: qa.report,
    metadata,
  };
}

function sanitizeChartSpec(chart?: SlideContent["chartSpec"]): SlideContent["chartSpec"] | undefined {
  if (!chart) return undefined;
  if (!chart.labels?.length || !chart.datasets?.length) return undefined;
  const firstData = chart.datasets[0]?.data;
  if (!firstData || firstData.length === 0) return undefined;
  return {
    ...chart,
    datasets: chart.datasets.map((ds) => ({
      ...ds,
      data: chart.labels.map((_, i) => (Number.isFinite(ds.data[i]) ? ds.data[i] : 0)),
    })),
  };
}

function ensureLayoutIntegrity(slide: SlideContent): SlideContent {
  const isChartLayout =
    slide.layoutType === "bar_chart" ||
    slide.layoutType === "line_chart" ||
    slide.layoutType === "pie_chart" ||
    slide.layoutType === "data_visualization";

  if (isChartLayout && !slide.chartSpec) {
    return {
      ...slide,
      layoutType: slide.statistics.length > 0 ? "statistical_dashboard" : "infographic",
    };
  }
  return slide;
}

export async function aiEditSingleSlide(params: {
  action:
    | "rewrite"
    | "professional"
    | "simplify"
    | "expand"
    | "shorten"
    | "change_layout"
    | "image_suggestion"
    | "improve_design"
    | "regenerate_slide"
    | "regenerate_diagram"
    | "change_diagram_type";
  targetLayout?: SlideLayoutType;
  targetDiagramType?: DiagramCategory;
  targetDiagramEngine?: DiagramEngineType;
  templateId?: string;
  slide: SlideContent;
  topic: string;
  sources: ResearchSource[];
  language: string;
  userId?: string;
}): Promise<SlideContent> {
  const routerCtx: RouterContext = { userId: params.userId };
  const tplId = params.templateId || "swiss-editorial";

  if (params.action === "regenerate_diagram" || params.action === "change_diagram_type") {
    const category =
      params.targetDiagramType ||
      params.slide.diagramSpec?.diagramType ||
      inferDiagramCategoryForSlide(params.slide) ||
      "flowchart";
    const engine = params.targetDiagramEngine || params.slide.diagramSpec?.engine;
    const dummyConfig = {
      topic: params.topic,
      presentationType: "General",
      slideCount: 10,
      templateId: tplId,
      researchDepth: "standard",
      customization: {
        primaryColor: "#496BFF",
        secondaryColor: "#56A69B",
        fontFamily: "Inter",
        language: params.language,
        audienceLevel: "Executive",
        contentDensity: "balanced",
        imageUsage: "balanced",
        chartUsage: "auto",
        citationStyle: "APA",
        includeReferencesSlide: true,
        includeSpeakerNotes: true,
      },
    } as PresentationConfigInput;

    const diagramSpec = await generateVisualDiagramForSlide({
      slide: params.slide,
      config: dummyConfig,
      forcedCategory: category,
      forcedEngine: engine,
      routerCtx,
    });

    return optimizeSlideLayout(
      {
        ...params.slide,
        diagramSpec: diagramSpec || params.slide.diagramSpec,
      },
      tplId
    );
  }

  if (params.action === "image_suggestion") {
    const colors = resolveSlideColors(tplId, undefined, params.slide.styleOverrides);
    const resolved = await resolveSlideVisualAsset({
      query: params.slide.imageSuggestion?.query || params.slide.title,
      title: params.slide.title,
      caption: params.slide.imageSuggestion?.caption,
      primaryColor: colors.primary,
      secondaryColor: colors.secondary,
      surfaceColor: colors.surface,
      textColor: colors.textPrimary,
    });

    return {
      ...params.slide,
      imageSuggestion: {
        query: params.slide.imageSuggestion?.query || params.slide.title,
        caption: resolved.caption,
        imageUrl: resolved.imageUrl,
        svgMarkup: resolved.svgMarkup,
        altText: resolved.altText,
        provider: resolved.provider,
        attribution: resolved.attribution,
        attributionUrl: resolved.attributionUrl,
        aspectRatio: resolved.aspectRatio,
      },
    };
  }

  const isFastTask =
    params.action === "rewrite" ||
    params.action === "simplify" ||
    params.action === "shorten";

  const actionInstructions: Record<string, string> = {
    rewrite: "Rewrite the slide copy to be sharper, clearer, and more engaging while preserving all factual accuracy.",
    professional: "Elevate the tone to executive/boardroom standard with crisp analytical phrasing.",
    simplify: "Simplify complex jargon into plain, high-clarity language with shorter bullet points.",
    expand: "Add richer supporting detail and explanatory nuance grounded strictly in the provided verified sources.",
    shorten: "Condense text and bullets by ~40% for maximum scannability without losing core meaning.",
    change_layout: `Restructure this slide's content to fit layoutType "${params.targetLayout || "two_column_comparison"}". Populate the required layout fields cleanly.`,
    improve_design: "Optimize the slide structure, layoutType choice, hierarchy, and visual pacing for maximum presentation impact.",
    regenerate_slide: "Regenerate this entire slide fresh with sharper structure, clear centralMessage, and grounded evidence.",
  };

  const res = await aiRouter.generateJSON<SlideContent>(
    isFastTask ? "fast_rewriting" : "content_generation",
    {
      systemInstruction: `You are SlideForge AI's slide editor assistant.
Modify the provided slide in ${params.language}.
Instruction: ${actionInstructions[params.action] || actionInstructions.rewrite}
STRICT RULES:
- Preserve slideNumber (${params.slide.slideNumber}).
- NEVER fabricate statistics, studies, or sourceKeys.
- Keep existing verified statistics and sourceKeys intact unless simplifying wording.`,
      prompt: `Deck Topic: ${params.topic}
Current Slide JSON:
${JSON.stringify(params.slide, null, 2)}

Verified Sources Available:
${JSON.stringify(
  params.sources.map((s) => ({
    sourceKey: s.sourceKey,
    title: s.sourceTitle,
    summary: s.relevantInformation,
  })),
  null,
  2
)}`,
      schema: SLIDE_ITEM_SCHEMA,
      thinkingLevel: isFastTask ? "low" : "medium",
    },
    routerCtx
  );

  return optimizeSlideLayout(
    ensureLayoutIntegrity({
      ...params.slide,
      ...res.data,
      slideNumber: params.slide.slideNumber,
      id: params.slide.id,
      diagramSpec: params.slide.diagramSpec,
      styleOverrides: params.slide.styleOverrides,
      layoutType:
        params.action === "change_layout" && params.targetLayout
          ? params.targetLayout
          : res.data.layoutType || params.slide.layoutType,
    }),
    tplId
  );
}
