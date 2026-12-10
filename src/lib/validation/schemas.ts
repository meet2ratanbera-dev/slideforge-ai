import { z } from "zod";

export const presentationTypeSchema = z.enum([
  "Academic",
  "Research",
  "Business",
  "Educational",
  "Corporate",
  "Project Presentation",
  "Marketing",
  "General",
]);

export const researchDepthSchema = z.enum(["quick", "standard", "deep"]);

export const slideLayoutSchema = z.enum([
  "title",
  "minimal_title",
  "section_divider",
  "introduction",
  "text_image",
  "image_led",
  "two_column",
  "two_column_comparison",
  "three_column_cards",
  "timeline",
  "process_diagram",
  "architecture_diagram",
  "technical_diagram",
  "statistical_dashboard",
  "data_visualization",
  "bar_chart",
  "line_chart",
  "pie_chart",
  "infographic",
  "quote",
  "case_study",
  "conclusion",
  "references",
]);

export const customizationSchema = z.object({
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#496BFF"),
  secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).default("#56A69B"),
  fontFamily: z.string().min(1).max(80).default("Inter"),
  language: z.string().min(1).max(40).default("English"),
  audienceLevel: z.enum(["Executive", "Technical", "Academic", "General", "Student"]).default("Executive"),
  contentDensity: z.enum(["concise", "balanced", "detailed"]).default("balanced"),
  imageUsage: z.enum(["none", "minimal", "balanced", "visual"]).default("balanced"),
  chartUsage: z.enum(["none", "auto", "data-heavy"]).default("auto"),
  citationStyle: z.enum(["APA", "MLA", "IEEE", "Chicago", "Inline"]).default("APA"),
  includeReferencesSlide: z.boolean().default(true),
  includeSpeakerNotes: z.boolean().default(true),
});

export const researchOutlineRequestSchema = z.object({
  topic: z.string().min(3, "Topic must be at least 3 characters").max(500),
  description: z.string().max(2000).optional(),
  additionalInstructions: z.string().max(2000).optional(),
  referenceUrl: z.string().url().optional().or(z.literal("")),
  uploadedDocumentText: z.string().max(40000).optional(),
  uploadedDocumentName: z.string().max(255).optional(),
  presentationType: presentationTypeSchema.default("Business"),
  slideCount: z.number().int().min(3).max(30).default(10),
  templateId: z.string().min(1).max(60).default("swiss-editorial"),
  customization: customizationSchema,
  researchDepth: researchDepthSchema.default("standard"),
});

export const generatePresentationRequestSchema = z.object({
  config: researchOutlineRequestSchema,
  outline: z.object({
    title: z.string().min(1).max(240),
    subtitle: z.string().max(300).default(""),
    executiveSummary: z.string().max(2000).default(""),
    topicAnalysis: z.any().optional(),
    storyline: z.any().optional(),
    conflictingFindings: z.array(z.string()).optional(),
    slides: z.array(
      z.object({
        slideNumber: z.number().int().min(1),
        title: z.string().min(1).max(200),
        layoutType: slideLayoutSchema,
        centralMessage: z.string().optional(),
        keyPoints: z.array(z.string()).default([]),
        sourceKeys: z.array(z.string()).default([]),
        suggestedDataPoint: z.string().optional(),
        suggestedVisualType: z.string().optional(),
        recommendedDiagramEngine: z.enum(["mermaid", "excalidraw", "d2", "svg"]).optional(),
      })
    ).min(1).max(30),
    keyStatistics: z.array(z.any()).default([]),
  }),
  sources: z.array(
    z.object({
      sourceKey: z.string(),
      sourceUrl: z.string().url(),
      sourceTitle: z.string(),
      publisher: z.string().default(""),
      authorityTier: z.enum([
        "government",
        "academic",
        "journal",
        "official_report",
        "reputable_news",
        "web",
      ]).default("web"),
      credibilityScore: z.number().min(0).max(1).default(0.7),
      publicationDate: z.string().nullable().default(null),
      accessDate: z.string(),
      relevantInformation: z.string(),
      verifiedClaims: z.array(z.any()).default([]),
    })
  ),
});

export const aiSlideEditRequestSchema = z.object({
  presentationId: z.string().uuid().optional(),
  action: z.enum([
    "rewrite",
    "professional",
    "simplify",
    "expand",
    "shorten",
    "change_layout",
    "image_suggestion",
    "improve_design",
    "regenerate_slide",
    "regenerate_diagram",
    "change_diagram_type",
  ]),
  targetLayout: slideLayoutSchema.optional(),
  targetDiagramType: z
    .enum([
      "flowchart",
      "process",
      "architecture",
      "mind_map",
      "concept_map",
      "timeline",
      "comparison",
      "hierarchy",
      "network",
      "decision_tree",
      "cycle",
      "infographic",
      "technical_illustration",
    ])
    .optional(),
  targetDiagramEngine: z.enum(["mermaid", "excalidraw", "d2", "svg"]).optional(),
  templateId: z.string().optional(),
  slide: z.any(),
  topic: z.string().min(1),
  sources: z.array(z.any()).default([]),
  language: z.string().default("English"),
});

export const exportRequestSchema = z.object({
  presentationId: z.string().uuid().optional(),
  title: z.string().min(1).max(240),
  templateId: z.string().default("swiss-editorial"),
  customization: customizationSchema.optional(),
  slides: z.array(z.any()).min(1),
  sources: z.array(z.any()).default([]),
});
