import { describe, expect, it, vi } from "vitest";
import { GeminiAIProvider } from "@/lib/ai/gemini";
import {
  classifySourceAuthority,
  extractDateHint,
  inferPublisherName,
  isLowQualityDomain,
} from "@/lib/research/credibility";
import { formatSourceCitation } from "@/lib/research/citations";
import { SLIDE_TEMPLATES, getTemplateById, resolveSlideColors } from "@/lib/slides/templates";
import { generatePptxBuffer } from "@/lib/export/pptx";
import { buildOutlineMarkdown, generatePdfBuffer } from "@/lib/export/pdf";
import { researchOutlineRequestSchema } from "@/lib/validation/schemas";
import type { ResearchSource, SlideContent } from "@/types/presentation";

const SAMPLE_SOURCES: ResearchSource[] = [
  {
    sourceKey: "S1",
    sourceUrl: "https://www.nih.gov/research-matters/ai-radiology-2024",
    sourceTitle: "AI Triage Systems in Clinical Radiology",
    publisher: "NIH",
    authorityTier: "government",
    credibilityScore: 0.96,
    publicationDate: "2024-05-12",
    accessDate: "2026-12-07T00:00:00Z",
    relevantInformation: "Clinical validation of automated radiology workflows.",
    verifiedClaims: [],
  },
  {
    sourceKey: "S2",
    sourceUrl: "https://www.nature.com/articles/s41591-024-0001",
    sourceTitle: "Prospective Evaluation of Diagnostic Models",
    publisher: "Nature",
    authorityTier: "journal",
    credibilityScore: 0.94,
    publicationDate: "2024",
    accessDate: "2026-12-07T00:00:00Z",
    relevantInformation: "Sensitivity and specificity metrics across hospital cohorts.",
    verifiedClaims: [],
  },
];

const SAMPLE_SLIDES: SlideContent[] = [
  {
    slideNumber: 1,
    title: "AI in Clinical Diagnostics",
    subtitle: "Evidence-Based Review",
    mainContent: "",
    bulletPoints: [],
    statistics: [],
    layoutType: "title",
    sourceKeys: ["S1"],
    speakerNotes: "Opening slide.",
  },
  {
    slideNumber: 2,
    title: "Key Clinical Metrics",
    subtitle: "Verified performance indicators",
    mainContent: "",
    bulletPoints: ["Turnaround time improved across acute stroke triage."],
    statistics: [
      { label: "Diagnostic Sensitivity", value: "94.2%", sourceKey: "S2", isEstimate: false },
      { label: "Triage Reduction", value: "-31%", sourceKey: "S1", isEstimate: false },
    ],
    layoutType: "statistical_dashboard",
    sourceKeys: ["S1", "S2"],
    speakerNotes: "Review key metrics.",
  },
  {
    slideNumber: 3,
    title: "Adoption by Specialty",
    subtitle: "Cleared clinical systems",
    mainContent: "",
    bulletPoints: ["Radiology leads adoption."],
    statistics: [],
    chartSpec: {
      type: "bar",
      title: "Share by Department",
      unit: "%",
      labels: ["Radiology", "Cardiology", "Pathology"],
      datasets: [{ label: "Cleared Tools", data: [76, 12, 12] }],
      sourceKey: "S1",
    },
    layoutType: "bar_chart",
    sourceKeys: ["S1"],
    speakerNotes: "Explain bar chart.",
  },
  {
    slideNumber: 4,
    title: "References",
    subtitle: "APA Citations",
    mainContent: "",
    bulletPoints: SAMPLE_SOURCES.map((s) => formatSourceCitation(s, "APA")),
    statistics: [],
    layoutType: "references",
    sourceKeys: ["S1", "S2"],
    speakerNotes: "",
  },
];

describe("Research Credibility & Citations", () => {
  it("prioritizes government, journal, and academic domains over generic web", () => {
    expect(classifySourceAuthority("https://www.nih.gov/study").tier).toBe("government");
    expect(classifySourceAuthority("https://www.nature.com/articles/123").tier).toBe("journal");
    expect(classifySourceAuthority("https://ai.stanford.edu/paper").tier).toBe("academic");
    expect(classifySourceAuthority("https://example.com/blog").tier).toBe("web");
    expect(isLowQualityDomain("https://www.pinterest.com/pin/1")).toBe(true);
  });

  it("extracts publisher names and publication date hints", () => {
    expect(inferPublisherName("https://www.who.int/news")).toBe("Who");
    expect(extractDateHint("Published on 2024-11-05 by NIH", "https://nih.gov")).toBe("2024-11-05");
  });

  it("formats APA and IEEE citations cleanly", () => {
    const apa = formatSourceCitation(SAMPLE_SOURCES[0], "APA");
    const ieee = formatSourceCitation(SAMPLE_SOURCES[0], "IEEE");
    expect(apa).toContain("NIH.");
    expect(apa).toContain("https://www.nih.gov");
    expect(ieee).toContain("[S1]");
  });
});

describe("Templates & Validation", () => {
  it("contains all 10 required curated templates", () => {
    expect(SLIDE_TEMPLATES).toHaveLength(10);
    expect(getTemplateById("modern-dark").isDark).toBe(true);
    expect(resolveSlideColors("minimalist", { primaryColor: "#112233" }).primary).toBe("#112233");
  });

  it("validates wizard input bounds via Zod", () => {
    const valid = researchOutlineRequestSchema.parse({
      topic: "Deep Learning in Healthcare",
      presentationType: "Research",
      slideCount: 10,
      templateId: "academic-research",
      customization: {},
      researchDepth: "standard",
    });
    expect(valid.slideCount).toBe(10);
    expect(() =>
      researchOutlineRequestSchema.parse({
        topic: "AI",
        slideCount: 10,
        customization: {},
      })
    ).toThrow();
  });
});

describe("Unified Export Engine (PPTX, PDF, Outline)", () => {
  it("generates a valid PPTX buffer with PK zip signature", async () => {
    const buf = await generatePptxBuffer({
      title: "AI in Clinical Diagnostics",
      templateId: "minimalist",
      slides: SAMPLE_SLIDES,
      sources: SAMPLE_SOURCES,
    });
    expect(buf.byteLength).toBeGreaterThan(5000);
    expect(buf.subarray(0, 2).toString("utf8")).toBe("PK");
  });

  it("generates a valid vector PDF buffer with %PDF- header", async () => {
    const buf = await generatePdfBuffer({
      title: "AI in Clinical Diagnostics",
      templateId: "modern-dark",
      slides: SAMPLE_SLIDES,
      sources: SAMPLE_SOURCES,
    });
    expect(buf.byteLength).toBeGreaterThan(2000);
    expect(buf.subarray(0, 5).toString("utf8")).toBe("%PDF-");
  });

  it("builds a clean Markdown outline with verified sources", () => {
    const md = buildOutlineMarkdown({
      title: "AI in Clinical Diagnostics",
      topic: "Healthcare AI",
      slides: SAMPLE_SLIDES,
      sources: SAMPLE_SOURCES,
      citationStyle: "APA",
    });
    expect(md).toContain("# AI in Clinical Diagnostics");
    expect(md).toContain("## Verified Research Sources");
    expect(md).toContain("https://www.nih.gov");
  });
});

describe("GeminiAIProvider Fallback", () => {
  it("falls back to secondary model when primary hits 429 rate limit", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key-value";
    const createMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("429 Rate limit exceeded for model gemini-4-hydrogen"))
      .mockResolvedValueOnce({
        output_text: JSON.stringify({ ok: true }),
      });

    const provider = new GeminiAIProvider("gemini-4-hydrogen", "gemini-3.5-flash-lite");
    (provider as unknown as { client: unknown }).client = {
      interactions: { create: createMock },
    };

    const result = await provider.generateJSON<{ ok: boolean }>({
      systemInstruction: "Return JSON",
      prompt: "Ping",
      schema: { type: "object", properties: { ok: { type: "boolean" } } },
    });

    expect(result).toEqual({ ok: true });
    expect(createMock).toHaveBeenCalledTimes(2);
    expect(createMock.mock.calls[0][0].model).toBe("gemini-4-hydrogen");
    expect(createMock.mock.calls[0][0].generation_config).toEqual({ thinking_level: "medium" });
    expect(createMock.mock.calls[1][0].model).toBe("gemini-3.5-flash-lite");
  });

  it("throws 429 AI_RATE_LIMIT when fallback also hits 429", async () => {
    process.env.GEMINI_API_KEY = "test-gemini-key-value";
    const createMock = vi
      .fn()
      .mockRejectedValue(new Error("429 RESOURCE_EXHAUSTED"));

    const provider = new GeminiAIProvider("gemini-4-hydrogen", "gemini-3.5-flash-lite");
    (provider as unknown as { client: unknown }).client = {
      interactions: { create: createMock },
    };

    await expect(
      provider.generateText({
        systemInstruction: "Test",
        prompt: "Ping",
      })
    ).rejects.toMatchObject({
      statusCode: 429,
      code: "AI_RATE_LIMIT",
    });
  });
});
