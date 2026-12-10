import type {
  AIProviderExecutionRecord,
  PresentationConfigInput,
  PresentationOutline,
  ResearchProgressEvent,
  ResearchSource,
  SlideStatistic,
  StorylineArchitecture,
  TopicAnalysis,
  VerifiedClaim,
} from "@/types/presentation";
import { aiRouter, type RouterContext } from "@/lib/ai/router";
import { getSystemGovernanceSettings } from "@/lib/ai/registry";
import {
  PRESENTATION_OUTLINE_SCHEMA,
  RESEARCH_QUERIES_SCHEMA,
  RESEARCH_SYNTHESIS_AND_OUTLINE_SCHEMA,
  TOPIC_ANALYSIS_SCHEMA,
} from "@/lib/ai/schemas";
import { getResearchProvider, type WebSearchResultItem } from "./provider";
import {
  classifySourceAuthority,
  extractDateHint,
  inferPublisherName,
  isLowQualityDomain,
} from "./credibility";

export interface ResearchAndOutlineResult {
  topicAnalysis: TopicAnalysis;
  sources: ResearchSource[];
  outline: PresentationOutline;
  modelsUsed: AIProviderExecutionRecord[];
  warnings: string[];
}

const DEPTH_SETTINGS = {
  quick: { queryCount: 3, maxResultsPerQuery: 4, extractTopN: 3, maxSources: 6 },
  standard: { queryCount: 4, maxResultsPerQuery: 5, extractTopN: 6, maxSources: 10 },
  deep: { queryCount: 6, maxResultsPerQuery: 6, extractTopN: 10, maxSources: 15 },
} as const;

// Short-lived in-memory research cache to avoid duplicate Tavily API calls on retries
const RESEARCH_CACHE = new Map<
  string,
  { timestamp: number; sources: ResearchSource[] }
>();
const CACHE_TTL_MS = 10 * 60 * 1000;

export async function runResearchAndOutlinePipeline(
  config: PresentationConfigInput,
  onProgress?: (event: ResearchProgressEvent) => void,
  userId?: string
): Promise<ResearchAndOutlineResult> {
  const research = getResearchProvider();
  const governance = await getSystemGovernanceSettings();
  const depthCfg = DEPTH_SETTINGS[config.researchDepth];
  const maxQueries = Math.min(depthCfg.queryCount, governance.researchMaxQueries);
  const maxSources = Math.min(depthCfg.maxSources, governance.researchMaxSources);
  const accessDate = new Date().toISOString();

  const executionLog: AIProviderExecutionRecord[] = [];
  const warnings: string[] = [];
  const routerCtx: RouterContext = {
    userId,
    executionLog,
    onFallback: (notice) => {
      warnings.push(notice);
    },
  };

  // ============================================================================
  // STAGE 1: TOPIC UNDERSTANDING
  // ============================================================================
  onProgress?.({
    stage: "understanding_topic",
    stepNumber: "01",
    label: "Understanding the topic",
    detail: `Analyzing "${config.topic}" — complexity, audience depth, learning objectives, and search strategy.`,
    status: "active",
  });

  const topicAnalysisRes = await aiRouter.generateJSON<TopicAnalysis>(
    "research_planning",
    {
      systemInstruction: `You are a principal research analyst and curriculum architect.
Analyze the user's presentation topic thoroughly before any web search or slide drafting.
Determine mainTopic, concrete subtopics, complexity, intendedAudience, 3-5 measurable learningObjectives, presentationPurpose, requiredTechnicalDepth, and recommendedVisualDomains (e.g. architecture diagrams, historical timelines, statistical charts, process flows).
Respond in ${config.customization.language}.`,
      prompt: `Topic: ${config.topic}
Presentation Type: ${config.presentationType}
Audience Level: ${config.customization.audienceLevel}
Target Slide Count: ${config.slideCount}
Description: ${config.description || "None"}
Additional Instructions: ${config.additionalInstructions || "None"}
Uploaded Document Excerpt: ${config.uploadedDocumentText ? config.uploadedDocumentText.slice(0, 3000) : "None"}`,
      schema: TOPIC_ANALYSIS_SCHEMA,
      thinkingLevel: "medium",
    },
    routerCtx
  );

  const topicAnalysis = topicAnalysisRes.data;

  // Generate diverse multi-angle queries including primary academic/government targets
  const queryPlanRes = await aiRouter.generateJSON<{
    topicContext: string;
    queries: string[];
    priorityAngles: string[];
  }>(
    "research_planning",
    {
      systemInstruction: `You are a senior research strategist. Generate ${maxQueries} diverse, high-signal search queries (under 200 chars each) covering:
1. Foundational principles & official technical documentation / peer-reviewed papers
2. Empirical statistics, benchmarks, and publication dates
3. Real-world case studies, architectures, or institutional reports
4. Government, university, or standards-body publications (e.g. .gov, .edu, arxiv, nature, ieee, iea, who)`,
      prompt: `Topic Analysis:
${JSON.stringify(topicAnalysis, null, 2)}
Generate exactly ${maxQueries} search queries.`,
      schema: RESEARCH_QUERIES_SCHEMA,
      thinkingLevel: "low",
    },
    routerCtx
  );

  const queries = (queryPlanRes.data.queries || [config.topic]).slice(0, maxQueries);

  onProgress?.({
    stage: "understanding_topic",
    stepNumber: "01",
    label: "Understanding the topic",
    detail: `Mapped ${topicAnalysis.subtopics.length} subtopics (${topicAnalysis.complexity} depth) and ${queries.length} targeted research queries.`,
    status: "completed",
    providerUsed: topicAnalysisRes.provider,
    modelUsed: topicAnalysisRes.modelId,
  });

  // ============================================================================
  // STAGE 2: DEEP RESEARCH & KNOWLEDGE BASE
  // ============================================================================
  onProgress?.({
    stage: "searching_sources",
    stepNumber: "02",
    label: "Researching reliable sources",
    detail: `Searching independent publications (academic, government, technical docs) across ${queries.length} queries.`,
    status: "active",
  });

  const cacheKey = `${config.topic.trim().toLowerCase()}::${config.researchDepth}::${config.referenceUrl || ""}`;
  const cached = RESEARCH_CACHE.get(cacheKey);
  let sources: ResearchSource[] = [];

  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS && !config.uploadedDocumentText) {
    sources = cached.sources.slice(0, maxSources);
  } else {
    const searchDepth = config.researchDepth === "quick" ? "basic" : "advanced";
    const searchResponses = await Promise.all(
      queries.map((q) =>
        research
          .search(q, {
            searchDepth,
            maxResults: depthCfg.maxResultsPerQuery,
          })
          .catch(() => [] as WebSearchResultItem[])
      )
    );

    const urlMap = new Map<
      string,
      WebSearchResultItem & { authorityScore: number; authorityTier: ResearchSource["authorityTier"] }
    >();

    for (const list of searchResponses) {
      for (const item of list) {
        if (!item.url || isLowQualityDomain(item.url)) continue;
        const { tier, baseScore } = classifySourceAuthority(item.url);
        const academicBoost =
          governance.prioritizeAcademicSources &&
          (tier === "government" || tier === "journal" || tier === "academic")
            ? 0.08
            : 0;
        const combinedScore = Math.min(
          1,
          baseScore * 0.6 + Math.min(1, item.score) * 0.4 + academicBoost
        );
        const existing = urlMap.get(item.url);
        if (!existing || combinedScore > existing.authorityScore) {
          urlMap.set(item.url, {
            ...item,
            authorityScore: combinedScore,
            authorityTier: tier,
          });
        }
      }
    }

    const rankedCandidates = Array.from(urlMap.values())
      .sort((a, b) => b.authorityScore - a.authorityScore)
      .slice(0, maxSources);

    const urlsToExtract = rankedCandidates.slice(0, depthCfg.extractTopN).map((c) => c.url);
    if (config.referenceUrl && !urlsToExtract.includes(config.referenceUrl)) {
      urlsToExtract.unshift(config.referenceUrl);
    }

    const extractedPages = await research.extract(urlsToExtract, config.topic);
    const extractedMap = new Map(extractedPages.map((p) => [p.url, p.rawContent]));

    if (config.referenceUrl && !urlMap.has(config.referenceUrl)) {
      const refContent = extractedMap.get(config.referenceUrl) || "";
      const { tier, baseScore } = classifySourceAuthority(config.referenceUrl);
      rankedCandidates.unshift({
        title: `User Reference: ${inferPublisherName(config.referenceUrl)}`,
        url: config.referenceUrl,
        content: refContent.slice(0, 2200),
        score: 1,
        authorityScore: baseScore,
        authorityTier: tier,
      });
    }

    sources = rankedCandidates.slice(0, maxSources).map((item, idx) => {
      const extracted = extractedMap.get(item.url);
      const bodyText = extracted ? extracted.slice(0, 5000) : item.content;
      return {
        sourceKey: `S${idx + 1}`,
        sourceUrl: item.url,
        sourceTitle: item.title,
        publisher: inferPublisherName(item.url, item.title),
        authorityTier: item.authorityTier,
        credibilityScore: Number(item.authorityScore.toFixed(2)),
        publicationDate: item.publishedDate || extractDateHint(bodyText, item.url),
        accessDate,
        relevantInformation: bodyText,
        verifiedClaims: [],
      };
    });

    if (sources.length > 0) {
      RESEARCH_CACHE.set(cacheKey, { timestamp: Date.now(), sources });
    }
  }

  onProgress?.({
    stage: "searching_sources",
    stepNumber: "02",
    label: "Researching reliable sources",
    detail: `Indexed ${sources.length} independent sources prioritized by institutional & peer-reviewed authority.`,
    status: "completed",
    sourcesFound: sources.length,
  });

  // ============================================================================
  // STAGE 3: CONTENT ARCHITECTURE AGENT & KNOWLEDGE SYNTHESIS
  // ============================================================================
  onProgress?.({
    stage: "organising_content",
    stepNumber: "03",
    label: "Organizing the presentation",
    detail: "Synthesizing verified claims, resolving conflicts, designing narrative storyline, and planning visual layouts.",
    status: "active",
    sourcesFound: sources.length,
  });

  let keyStatistics: SlideStatistic[] = [];
  let outline: PresentationOutline;

  const architectureRules = `You are a principal presentation architect and strict fact-checking research analyst.
Design a cohesive, non-repetitive ${config.slideCount}-slide presentation storyline and outline in ${config.customization.language}.

PEDAGOGICAL & STRUCTURAL PRINCIPLES:
1. Build a true narrative arc first in "storyline": determine prerequisites, what must be explained first, concept dependencies, and how the deck concludes.
2. Adapt structure to the topic and ${config.slideCount} slide count — NEVER pad slides with filler or generic fluff.
3. For Academic/Research topics, cover context -> fundamentals -> mechanism/architecture -> methodology/workflow -> empirical evidence/charts -> case studies -> trade-offs/limitations -> future scope -> conclusion -> references (scaled to ${config.slideCount} slides).
4. STRICT FACTUAL GROUNDING:
   - NEVER fabricate statistics, papers, authors, survey results, dates, or citations.
   - Every statistic MUST appear in the provided sources or uploaded document.
   - Mark forecasts/projections with isEstimate: true.
   - Flag any conflicting statistics or findings in conflictingFindings.
5. VISUAL INTELLIGENCE PLANNING:
   - Match layoutType to content: never repeat the same layoutType on consecutive slides.
   - Use "architecture_diagram" for systems/neural/software structures, "technical_diagram" for concept maps/decision trees/networks, "process_diagram" for lifecycles/workflows, "timeline" for historical progression, "two_column_comparison" for pros/cons or trade-offs, "three_column_cards" for 3 pillars, "bar_chart"/"line_chart"/"pie_chart"/"data_visualization" ONLY when verified numerical data exists, "statistical_dashboard" for KPIs, "case_study" for real-world examples.
6. Slide 1 MUST be "title" or "minimal_title".
7. ${config.customization.includeReferencesSlide ? `Slide ${config.slideCount} MUST be "references".` : "Do NOT include a references slide."}
8. Only cite sourceKeys from [${sources.map((s) => s.sourceKey).join(", ")}].`;

  if (sources.length > 0 || config.uploadedDocumentText) {
    const sourceCorpus = sources
      .map(
        (s) =>
          `[${s.sourceKey}] (${s.authorityTier.toUpperCase()} | ${s.publisher} | Date: ${s.publicationDate || "Unknown"})
Title: ${s.sourceTitle}
URL: ${s.sourceUrl}
Excerpt: ${s.relevantInformation.slice(0, 2400)}`
      )
      .join("\n\n---\n\n");

    const combinedRes = await aiRouter.generateJSON<{
      synthesizedSources: {
        sourceKey: string;
        publicationDate: string | null;
        relevantInformation: string;
        verifiedClaims: VerifiedClaim[];
      }[];
      conflictingFindings?: string[];
      storyline: StorylineArchitecture;
      outline: PresentationOutline;
    }>(
      "research_planning",
      {
        systemInstruction: architectureRules,
        prompt: `Topic Analysis:
${JSON.stringify(topicAnalysis, null, 2)}

Presentation Type: ${config.presentationType}
Audience Level: ${config.customization.audienceLevel}
Content Density: ${config.customization.contentDensity}
Chart Usage Preference: ${config.customization.chartUsage}
Exact Slide Count: ${config.slideCount}

Uploaded User Document (${config.uploadedDocumentName || "none"}):
${config.uploadedDocumentText ? config.uploadedDocumentText.slice(0, 6000) : "None"}

Retrieved Sources:
${sourceCorpus || "No external web sources returned."}

Produce:
1. synthesizedSources with verifiedClaims linked to sourceKey (and conflictingFindings if sources disagree).
2. storyline architecture defining the pedagogical sequence and dependencies.
3. ${config.slideCount}-slide outline with centralMessage, layoutType, suggestedVisualType, and recommendedDiagramEngine.`,
        schema: RESEARCH_SYNTHESIS_AND_OUTLINE_SCHEMA,
        thinkingLevel: "high",
      },
      routerCtx
    );

    const synthMap = new Map(
      (combinedRes.data.synthesizedSources || []).map((s) => [s.sourceKey, s])
    );
    for (const src of sources) {
      const syn = synthMap.get(src.sourceKey);
      if (syn) {
        src.publicationDate = syn.publicationDate || src.publicationDate;
        src.relevantInformation =
          syn.relevantInformation || src.relevantInformation.slice(0, 500);
        src.verifiedClaims = syn.verifiedClaims || [];
      } else {
        src.relevantInformation = src.relevantInformation.slice(0, 500);
      }
    }

    const validKeys = new Set(sources.map((s) => s.sourceKey));
    outline = combinedRes.data.outline;
    outline.topicAnalysis = topicAnalysis;
    outline.storyline = combinedRes.data.storyline;
    outline.conflictingFindings = combinedRes.data.conflictingFindings || [];

    keyStatistics = (outline.keyStatistics || []).filter(
      (stat) => !stat.sourceKey || validKeys.has(stat.sourceKey) || stat.sourceKey === "DOC"
    );
    outline.keyStatistics = keyStatistics;
  } else {
    const outlineRes = await aiRouter.generateJSON<PresentationOutline>(
      "research_planning",
      {
        systemInstruction: architectureRules,
        prompt: `Topic Analysis:
${JSON.stringify(topicAnalysis, null, 2)}
Presentation Type: ${config.presentationType}
Audience Level: ${config.customization.audienceLevel}
Content Density: ${config.customization.contentDensity}
Exact Slide Count: ${config.slideCount}

Note: No external web sources were returned. Build a rigorous conceptual structure without fabricating numerical statistics or citations.`,
        schema: PRESENTATION_OUTLINE_SCHEMA,
        thinkingLevel: "medium",
      },
      routerCtx
    );

    outline = outlineRes.data;
    outline.topicAnalysis = topicAnalysis;
  }

  outline.slides = normalizeOutlineSlides(
    outline.slides,
    config.slideCount,
    config.customization.includeReferencesSlide
  );
  if (!outline.keyStatistics || outline.keyStatistics.length === 0) {
    outline.keyStatistics = keyStatistics;
  }

  onProgress?.({
    stage: "organising_content",
    stepNumber: "03",
    label: "Organizing the presentation",
    detail: `Storyline & ${outline.slides.length}-slide architecture ready (${keyStatistics.length} verified statistics).`,
    status: "completed",
    sourcesFound: sources.length,
    totalSlides: outline.slides.length,
    fallbackNotice: warnings.length > 0 ? warnings[warnings.length - 1] : undefined,
  });

  return {
    topicAnalysis,
    sources,
    outline,
    modelsUsed: executionLog,
    warnings,
  };
}

function normalizeOutlineSlides(
  slides: PresentationOutline["slides"],
  targetCount: number,
  includeReferences: boolean
): PresentationOutline["slides"] {
  const result = [...slides].slice(0, targetCount);

  while (result.length < targetCount) {
    const idx = result.length + 1;
    result.push({
      slideNumber: idx,
      title:
        idx === targetCount && includeReferences
          ? "References & Verified Sources"
          : `Key Synthesis ${idx}`,
      layoutType:
        idx === targetCount && includeReferences ? "references" : "two_column",
      keyPoints: ["Synthesized overview grounded in topic analysis."],
      sourceKeys: [],
    });
  }

  return result.map((s, i) => {
    const num = i + 1;
    let layout = s.layoutType;
    if (num === 1 && layout !== "title" && layout !== "minimal_title") layout = "title";
    if (includeReferences && num === targetCount) layout = "references";
    return {
      ...s,
      slideNumber: num,
      layoutType: layout,
    };
  });
}
