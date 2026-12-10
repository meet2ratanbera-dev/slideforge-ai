import { describe, expect, it } from "vitest";
import { selectCandidateModels } from "@/lib/ai/router";
import { DEFAULT_MODEL_REGISTRY, type ProviderConfigRecord } from "@/lib/ai/registry";
import {
  buildDiagramSpec,
  selectDiagramEngine,
  validateAndRepairDiagramSpec,
} from "@/lib/visuals/diagram-engine";
import { generateTechnicalSvgIllustration } from "@/lib/visuals/image-engine";
import { optimizeSlideLayout, scoreSlideLayout } from "@/lib/slides/layout-engine";
import { runDeterministicQualityChecks } from "@/lib/ai/quality-assurance";
import { SLIDE_TEMPLATES, getTemplateById } from "@/lib/slides/templates";
import { generatePptxBuffer } from "@/lib/export/pptx";
import { generatePdfBuffer } from "@/lib/export/pdf";
import type {
  PresentationConfigInput,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";

const MOCK_PROVIDERS: ProviderConfigRecord[] = [
  { provider: "gemini", displayName: "Gemini", enabled: true, hasApiKey: true, apiKey: "g", priorityOrder: 1, configJson: {} },
  { provider: "groq", displayName: "Groq", enabled: true, hasApiKey: true, apiKey: "q", priorityOrder: 2, configJson: {} },
  { provider: "openrouter", displayName: "OpenRouter", enabled: true, hasApiKey: true, apiKey: "o", priorityOrder: 3, configJson: {} },
  { provider: "ollama", displayName: "Ollama", enabled: true, hasApiKey: false, baseUrl: "http://127.0.0.1:11434", priorityOrder: 4, configJson: {} },
];

describe("Part 1: Multi-Model AI Router & Registry", () => {
  it("routes tasks to specialized models and avoids content generator model during verification", () => {
    const planning = selectCandidateModels({
      task: "research_planning",
      models: DEFAULT_MODEL_REGISTRY,
      providers: MOCK_PROVIDERS,
      requireJson: true,
    });
    expect(planning[0].provider).toBe("gemini");

    const fast = selectCandidateModels({
      task: "fast_rewriting",
      models: DEFAULT_MODEL_REGISTRY,
      providers: MOCK_PROVIDERS,
      requireJson: true,
    });
    expect(fast[0].capabilities).toContain("fast_inference");

    const verification = selectCandidateModels({
      task: "content_verification",
      models: DEFAULT_MODEL_REGISTRY,
      providers: MOCK_PROVIDERS,
      requireJson: true,
      avoidModelKey: `${planning[0].provider}:${planning[0].modelId}`,
    });
    expect(verification[0].provider).not.toBe("gemini");
    expect(verification.length).toBeGreaterThanOrEqual(2);
  });

  it("excludes disabled providers and unavailable models from routing", () => {
    const disabledGemini = MOCK_PROVIDERS.map((p) =>
      p.provider === "gemini" ? { ...p, enabled: false } : p
    );
    const candidates = selectCandidateModels({
      task: "content_generation",
      models: DEFAULT_MODEL_REGISTRY,
      providers: disabledGemini,
    });
    expect(candidates.every((c) => c.provider !== "gemini")).toBe(true);
    expect(candidates.length).toBeGreaterThan(0);
  });
});

describe("Part 3 & 4: Visual Intelligence & Multi-Engine Diagram Layer", () => {
  it("selects appropriate diagram engines instead of defaulting everything to Mermaid", () => {
    expect(selectDiagramEngine("flowchart")).toBe("mermaid");
    expect(selectDiagramEngine("architecture")).toBe("d2");
    expect(selectDiagramEngine("concept_map")).toBe("excalidraw");
    expect(selectDiagramEngine("mind_map")).toBe("svg");
    expect(selectDiagramEngine("cycle")).toBe("svg");
  });

  it("generates validated Mermaid, D2, Excalidraw JSON, and Custom SVG diagrams", () => {
    const nodes = [
      { id: "a", label: "Input Tokens", shape: "pill" as const },
      { id: "b", label: "Self-Attention", sublabel: "Multi-Head", shape: "rounded" as const },
      { id: "c", label: "Logits", shape: "database" as const },
    ];
    const edges = [
      { from: "a", to: "b", label: "Embed" },
      { from: "b", to: "c", label: "Project" },
    ];

    const mmd = buildDiagramSpec({ diagramType: "flowchart", engine: "mermaid", title: "Flow", nodes, edges });
    expect(mmd.source).toContain("flowchart LR");
    expect(mmd.svg).toContain("<svg");
    expect(mmd.validationStatus).toBe("valid");

    const d2 = buildDiagramSpec({ diagramType: "architecture", engine: "d2", title: "Arch", nodes, edges });
    expect(d2.source).toContain("direction: right");
    expect(d2.source).toContain("shape: cylinder");
    expect(d2.svg).toContain("<svg");

    const excal = buildDiagramSpec({ diagramType: "concept_map", engine: "excalidraw", title: "Concept", nodes, edges });
    const parsedExcal = JSON.parse(excal.source);
    expect(parsedExcal.type).toBe("excalidraw");
    expect(parsedExcal.elements.length).toBeGreaterThan(3);

    const mind = buildDiagramSpec({ diagramType: "mind_map", engine: "svg", title: "Mind", nodes, edges });
    expect(mind.svg).toContain('viewBox="0 0 840 400"');
    expect(mind.svg).toContain("Input Tokens");

    const cycle = buildDiagramSpec({ diagramType: "cycle", engine: "svg", title: "Cycle", nodes, edges });
    expect(cycle.svg).toContain("<circle");

    const repaired = validateAndRepairDiagramSpec({
      ...mind,
      edges: [...edges, { from: "missing", to: "c" }],
    });
    expect(repaired.validationStatus).toBe("repaired");
    expect(repaired.edges).toHaveLength(2);
  });

  it("generates domain-matched technical SVG illustrations", () => {
    const neuralSvg = generateTechnicalSvgIllustration({ query: "neural network transformer", title: "Transformer" });
    expect(neuralSvg).toContain("<svg");
    expect(neuralSvg).toContain("<circle");

    const energySvg = generateTechnicalSvgIllustration({ query: "solar grid battery", title: "Clean Grid" });
    expect(energySvg).toContain("<polygon");
  });
});

describe("Part 7, 8 & 9: Templates, Layout Scoring & Quality Assurance", () => {
  it("supports all 10 upgraded templates and preserves legacy ID aliases", () => {
    expect(SLIDE_TEMPLATES).toHaveLength(10);
    expect(getTemplateById("swiss-editorial").name).toBe("Swiss Editorial");
    expect(getTemplateById("midnight-technology").isDark).toBe(true);
    expect(getTemplateById("modern-dark").id).toBe("premium-dark");
    expect(getTemplateById("minimalist").id).toBe("minimalist-white");
  });

  it("scores slide layouts and repairs chart/layout mismatches automatically", () => {
    const brokenChartSlide: SlideContent = {
      slideNumber: 2,
      title: "Broken Chart",
      mainContent: "Summary explanation",
      bulletPoints: ["Point 1", "Point 2", "Point 3"],
      statistics: [{ label: "Adoption", value: "64%" }],
      layoutType: "bar_chart",
      sourceKeys: [],
      speakerNotes: "",
    };

    const score = scoreSlideLayout(brokenChartSlide, "swiss-editorial");
    expect(score.diagramVisibility).toBeLessThan(50);

    const fixed = optimizeSlideLayout(brokenChartSlide, "swiss-editorial");
    expect(fixed.layoutType).not.toBe("bar_chart");
    expect(fixed.layoutScore!.overall).toBeGreaterThan(score.overall);
  });

  it("detects duplicate titles and unverified source keys in deterministic QA", () => {
    const sources: ResearchSource[] = [
      {
        sourceKey: "S1",
        sourceUrl: "https://nih.gov/ai",
        sourceTitle: "NIH AI Report",
        publisher: "NIH",
        authorityTier: "government",
        credibilityScore: 0.96,
        publicationDate: "2025",
        accessDate: "2026-01-01",
        relevantInformation: "Verified study.",
        verifiedClaims: [],
      },
    ];
    const slides: SlideContent[] = [
      { slideNumber: 1, title: "Intro", mainContent: "", bulletPoints: [], statistics: [], layoutType: "title", sourceKeys: [], speakerNotes: "" },
      { slideNumber: 2, title: "Findings", mainContent: "Text", bulletPoints: ["A"], statistics: [], layoutType: "two_column", sourceKeys: ["S99"], speakerNotes: "" },
      { slideNumber: 3, title: "Findings", mainContent: "Text", bulletPoints: ["B"], statistics: [], layoutType: "two_column", sourceKeys: ["S1"], speakerNotes: "" },
    ];
    const qa = runDeterministicQualityChecks({
      slides,
      sources,
      config: {
        topic: "Test",
        presentationType: "Research",
        slideCount: 3,
        templateId: "swiss-editorial",
        researchDepth: "quick",
        customization: {
          primaryColor: "#496BFF",
          secondaryColor: "#56A69B",
          fontFamily: "Inter",
          language: "English",
          audienceLevel: "Academic",
          contentDensity: "balanced",
          imageUsage: "balanced",
          chartUsage: "auto",
          citationStyle: "APA",
          includeReferencesSlide: false,
          includeSpeakerNotes: true,
        },
      },
    });
    expect(qa.issues.some((i) => i.message.includes("S99"))).toBe(true);
    expect(qa.issues.some((i) => i.message.includes("Duplicate slide title"))).toBe(true);
  });
});

describe("Part 15: End-to-End Verification of 3 Test Presentations (PPTX + PDF + Template Switching)", () => {
  const TEST_DECKS: {
    name: string;
    templateA: string;
    templateB: string;
    config: PresentationConfigInput;
    sources: ResearchSource[];
    slides: SlideContent[];
  }[] = [
    {
      name: "1. Artificial Intelligence and Machine Learning",
      templateA: "midnight-technology",
      templateB: "scientific-presentation",
      config: {
        topic: "Artificial Intelligence and Machine Learning",
        presentationType: "Academic",
        slideCount: 6,
        templateId: "midnight-technology",
        researchDepth: "deep",
        customization: {
          primaryColor: "#496BFF",
          secondaryColor: "#56A69B",
          fontFamily: "Manrope",
          language: "English",
          audienceLevel: "Technical",
          contentDensity: "balanced",
          imageUsage: "balanced",
          chartUsage: "auto",
          citationStyle: "IEEE",
          includeReferencesSlide: true,
          includeSpeakerNotes: true,
        },
      },
      sources: [
        {
          sourceKey: "S1",
          sourceUrl: "https://arxiv.org/abs/1706.03762",
          sourceTitle: "Attention Is All You Need",
          publisher: "arXiv",
          authorityTier: "journal",
          credibilityScore: 0.94,
          publicationDate: "2017",
          accessDate: "2026-12-10",
          relevantInformation: "Transformer self-attention architecture eliminates recurrence.",
          verifiedClaims: [],
        },
      ],
      slides: [
        { slideNumber: 1, title: "Artificial Intelligence & Machine Learning", subtitle: "Architectures, Benchmarks & Production Systems", mainContent: "", bulletPoints: [], statistics: [], layoutType: "title", sourceKeys: ["S1"], speakerNotes: "Opening." },
        {
          slideNumber: 2,
          title: "Transformer Architecture Overview",
          mainContent: "Multi-head self-attention enables parallel sequence modeling.",
          bulletPoints: ["Positional encoding preserves token order", "Residual layer normalization stabilizes deep stacks"],
          statistics: [],
          diagramSpec: buildDiagramSpec({
            diagramType: "architecture",
            engine: "d2",
            title: "Transformer Block",
            nodes: [
              { id: "in", label: "Embeddings", shape: "pill" },
              { id: "attn", label: "Multi-Head Attention", shape: "rounded" },
              { id: "ffn", label: "Feed-Forward MLP", shape: "rounded" },
              { id: "out", label: "Output Head", shape: "database" },
            ],
            edges: [
              { from: "in", to: "attn", label: "Q,K,V" },
              { from: "attn", to: "ffn", label: "Residual" },
              { from: "ffn", to: "out" },
            ],
          }),
          layoutType: "architecture_diagram",
          sourceKeys: ["S1"],
          speakerNotes: "Architecture walkthrough.",
        },
        {
          slideNumber: 3,
          title: "ML Model Evaluation Pipeline",
          mainContent: "Structured training and validation lifecycle.",
          bulletPoints: [],
          statistics: [],
          diagramSpec: buildDiagramSpec({
            diagramType: "flowchart",
            engine: "mermaid",
            title: "ML Lifecycle",
            nodes: [
              { id: "d1", label: "Dataset Split" },
              { id: "d2", label: "Cross-Validation" },
              { id: "d3", label: "Drift Audit", shape: "diamond" },
            ],
            edges: [
              { from: "d1", to: "d2" },
              { from: "d2", to: "d3" },
            ],
          }),
          layoutType: "process_diagram",
          sourceKeys: ["S1"],
          speakerNotes: "Pipeline walkthrough.",
        },
        {
          slideNumber: 4,
          title: "Model Capability Comparison",
          mainContent: "",
          bulletPoints: ["Dense models optimize peak reasoning", "MoE models reduce active inference FLOPs"],
          statistics: [],
          chartSpec: {
            type: "radar",
            title: "Benchmark Profile",
            labels: ["Reasoning", "Coding", "Latency", "Context", "Efficiency"],
            datasets: [
              { label: "Dense 70B", data: [88, 85, 62, 80, 58] },
              { label: "MoE Sparse", data: [86, 84, 89, 82, 90] },
            ],
            sourceKey: "S1",
          },
          layoutType: "data_visualization",
          sourceKeys: ["S1"],
          speakerNotes: "Compare dense vs MoE.",
        },
        {
          slideNumber: 5,
          title: "Key Architectural Takeaways",
          mainContent: "Hybrid pipelines combine structured evaluation with rigorous grounding.",
          bulletPoints: ["Prioritize verified benchmarks", "Audit latency vs accuracy"],
          statistics: [],
          layoutType: "conclusion",
          sourceKeys: ["S1"],
          speakerNotes: "Conclusion.",
        },
        {
          slideNumber: 6,
          title: "References",
          mainContent: "",
          bulletPoints: ["[S1] Vaswani et al. (2017). Attention Is All You Need. arXiv."],
          statistics: [],
          layoutType: "references",
          sourceKeys: ["S1"],
          speakerNotes: "",
        },
      ],
    },
    {
      name: "2. Climate Change and Global Warming",
      templateA: "academic-research",
      templateB: "swiss-editorial",
      config: {
        topic: "Climate Change and Global Warming",
        presentationType: "Research",
        slideCount: 5,
        templateId: "academic-research",
        researchDepth: "deep",
        customization: {
          primaryColor: "#1D4ED8",
          secondaryColor: "#0D9488",
          fontFamily: "Georgia",
          language: "English",
          audienceLevel: "Academic",
          contentDensity: "balanced",
          imageUsage: "balanced",
          chartUsage: "data-heavy",
          citationStyle: "APA",
          includeReferencesSlide: true,
          includeSpeakerNotes: true,
        },
      },
      sources: [
        {
          sourceKey: "S1",
          sourceUrl: "https://www.ipcc.ch/report/ar6/syr/",
          sourceTitle: "IPCC AR6 Synthesis Report",
          publisher: "IPCC",
          authorityTier: "official_report",
          credibilityScore: 0.92,
          publicationDate: "2023",
          accessDate: "2026-12-10",
          relevantInformation: "Observed global surface temperature increase and emissions pathways.",
          verifiedClaims: [],
        },
      ],
      slides: [
        { slideNumber: 1, title: "Climate Change & Global Warming", subtitle: "Observed Warming, Feedback Loops & Mitigation Pathways", mainContent: "", bulletPoints: [], statistics: [], layoutType: "minimal_title", sourceKeys: ["S1"], speakerNotes: "Intro." },
        {
          slideNumber: 2,
          title: "Carbon Cycle Feedback Loop",
          mainContent: "Albedo loss and permafrost thaw amplify baseline radiative forcing.",
          bulletPoints: [],
          statistics: [],
          diagramSpec: buildDiagramSpec({
            diagramType: "cycle",
            engine: "svg",
            title: "Climate Feedback",
            nodes: [
              { id: "f1", label: "GHG Forcing" },
              { id: "f2", label: "Ocean Warming" },
              { id: "f3", label: "Ice Albedo Loss" },
              { id: "f4", label: "Higher Absorption" },
            ],
            edges: [
              { from: "f1", to: "f2" },
              { from: "f2", to: "f3" },
              { from: "f3", to: "f4" },
              { from: "f4", to: "f1" },
            ],
          }),
          layoutType: "infographic",
          sourceKeys: ["S1"],
          speakerNotes: "Explain amplifying feedbacks.",
        },
        {
          slideNumber: 3,
          title: "Emissions Trajectory by Decade",
          mainContent: "",
          bulletPoints: ["Power sector decarbonization drives near-term reductions"],
          statistics: [],
          chartSpec: {
            type: "area",
            title: "Global CO2e Pathways",
            unit: "GtCO2e/yr",
            labels: ["2010", "2020", "2030", "2040", "2050"],
            datasets: [{ label: "Net-Zero Pathway", data: [48, 52, 34, 16, 4] }],
            sourceKey: "S1",
          },
          layoutType: "line_chart",
          sourceKeys: ["S1"],
          speakerNotes: "Trend line.",
        },
        {
          slideNumber: 4,
          title: "Mitigation vs Adaptation",
          mainContent: "",
          bulletPoints: [],
          statistics: [],
          comparisonColumns: [
            { heading: "Mitigation", points: ["Grid electrification", "Methane abatement", "Industrial efficiency"] },
            { heading: "Adaptation", points: ["Coastal flood resilience", "Heat-resilient crops", "Early warning systems"] },
          ],
          layoutType: "two_column_comparison",
          sourceKeys: ["S1"],
          speakerNotes: "Dual policy strategy.",
        },
        {
          slideNumber: 5,
          title: "References",
          mainContent: "",
          bulletPoints: ["IPCC (2023). AR6 Synthesis Report. https://www.ipcc.ch/report/ar6/syr/"],
          statistics: [],
          layoutType: "references",
          sourceKeys: ["S1"],
          speakerNotes: "",
        },
      ],
    },
    {
      name: "3. Business Startup Pitch Presentation",
      templateA: "consulting-style",
      templateB: "modern-gradient",
      config: {
        topic: "Business Startup Pitch Presentation",
        presentationType: "Business",
        slideCount: 5,
        templateId: "consulting-style",
        researchDepth: "standard",
        customization: {
          primaryColor: "#1E3A8A",
          secondaryColor: "#56A69B",
          fontFamily: "Manrope",
          language: "English",
          audienceLevel: "Executive",
          contentDensity: "concise",
          imageUsage: "balanced",
          chartUsage: "auto",
          citationStyle: "APA",
          includeReferencesSlide: false,
          includeSpeakerNotes: true,
        },
      },
      sources: [],
      slides: [
        { slideNumber: 1, title: "HeliosGrid AI — Series A Pitch", subtitle: "Autonomous Grid Balancing for Commercial Fleets", mainContent: "", bulletPoints: [], statistics: [], layoutType: "title", sourceKeys: [], speakerNotes: "Hook." },
        {
          slideNumber: 2,
          title: "Traction & Unit Economics",
          mainContent: "",
          bulletPoints: ["Zero customer churn across 14 enterprise depots", "Payback period under 9 months"],
          statistics: [
            { label: "ARR Growth", value: "3.4x", context: "YoY expansion" },
            { label: "Gross Margin", value: "74%", context: "Software + telemetry" },
            { label: "Net Retention", value: "128%", context: "Enterprise cohort" },
          ],
          layoutType: "statistical_dashboard",
          sourceKeys: [],
          speakerNotes: "KPIs.",
        },
        {
          slideNumber: 3,
          title: "Three Strategic Moats",
          mainContent: "",
          bulletPoints: [],
          statistics: [],
          cards: [
            { title: "Telemetry Graph", body: "Real-time tariff & battery degradation modeling.", metric: "14M hrs" },
            { title: "OEM Integrations", body: "Pre-certified connectors for major EV chargers.", metric: "22 OEMs" },
            { title: "Automated Bidding", body: "Sub-second wholesale market dispatch.", metric: "+24% ROI" },
          ],
          layoutType: "three_column_cards",
          sourceKeys: [],
          speakerNotes: "Moats.",
        },
        {
          slideNumber: 4,
          title: "Go-To-Market Concept Map",
          mainContent: "Partner-led distribution accelerates fleet onboarding.",
          bulletPoints: ["Utility rebates reduce capex", "Depot operators expand site-by-site"],
          statistics: [],
          diagramSpec: buildDiagramSpec({
            diagramType: "concept_map",
            engine: "excalidraw",
            title: "GTM Flywheel",
            nodes: [
              { id: "g1", label: "Fleet Pilot" },
              { id: "g2", label: "Cost Savings" },
              { id: "g3", label: "Multi-Site Rollout" },
            ],
            edges: [
              { from: "g1", to: "g2", label: "90 days" },
              { from: "g2", to: "g3", label: "Expand" },
            ],
          }),
          layoutType: "technical_diagram",
          sourceKeys: [],
          speakerNotes: "GTM.",
        },
        {
          slideNumber: 5,
          title: "Use of Funds & 18-Month Roadmap",
          mainContent: "",
          bulletPoints: [],
          statistics: [],
          timelineItems: [
            { date: "Q1 2027", title: "ERCOT Dispatch", description: "Launch automated commercial bidding." },
            { date: "Q3 2027", title: "EU Expansion", description: "Certify grid-forming protocol in Germany." },
            { date: "Q1 2028", title: "100+ Depots", description: "Scale enterprise fleet portfolio." },
          ],
          layoutType: "timeline",
          sourceKeys: [],
          speakerNotes: "Roadmap.",
        },
      ],
    },
  ];

  for (const deck of TEST_DECKS) {
    it(`passes QA and exports valid PPTX + PDF for ${deck.name} across template switching`, async () => {
      const qa = runDeterministicQualityChecks({
        slides: deck.slides,
        sources: deck.sources,
        config: deck.config,
      });
      expect(qa.technicalScore).toBeGreaterThanOrEqual(85);
      expect(qa.visualScore).toBeGreaterThanOrEqual(75);

      const pptxA = await generatePptxBuffer({
        title: deck.name,
        templateId: deck.templateA,
        slides: deck.slides,
        sources: deck.sources,
      });
      expect(pptxA.subarray(0, 2).toString("utf8")).toBe("PK");
      expect(pptxA.byteLength).toBeGreaterThan(8000);

      // Switch template without losing slide content
      const pptxB = await generatePptxBuffer({
        title: deck.name,
        templateId: deck.templateB,
        slides: deck.slides,
        sources: deck.sources,
      });
      expect(pptxB.subarray(0, 2).toString("utf8")).toBe("PK");

      const pdfBuf = await generatePdfBuffer({
        title: deck.name,
        templateId: deck.templateB,
        slides: deck.slides,
        sources: deck.sources,
      });
      expect(pdfBuf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
      expect(pdfBuf.byteLength).toBeGreaterThan(3000);
    });
  }
});
