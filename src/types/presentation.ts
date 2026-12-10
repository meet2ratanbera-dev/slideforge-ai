export type PresentationType =
  | "Academic"
  | "Research"
  | "Business"
  | "Educational"
  | "Corporate"
  | "Project Presentation"
  | "Marketing"
  | "General";

export type ResearchDepth = "quick" | "standard" | "deep";

export type CitationStyle = "APA" | "MLA" | "IEEE" | "Chicago" | "Inline";

export type AudienceLevel = "Executive" | "Technical" | "Academic" | "General" | "Student";

export type ContentDensity = "concise" | "balanced" | "detailed";

export type ImageUsage = "none" | "minimal" | "balanced" | "visual";

export type ChartUsage = "none" | "auto" | "data-heavy";

export type AuthorityTier =
  | "government"
  | "academic"
  | "journal"
  | "official_report"
  | "reputable_news"
  | "web";

export type SlideLayoutType =
  | "title"
  | "minimal_title"
  | "section_divider"
  | "introduction"
  | "text_image"
  | "image_led"
  | "two_column"
  | "two_column_comparison"
  | "three_column_cards"
  | "timeline"
  | "process_diagram"
  | "architecture_diagram"
  | "technical_diagram"
  | "statistical_dashboard"
  | "data_visualization"
  | "bar_chart"
  | "line_chart"
  | "pie_chart"
  | "infographic"
  | "quote"
  | "case_study"
  | "conclusion"
  | "references";

export const ALL_SLIDE_LAYOUTS: { value: SlideLayoutType; label: string; description: string }[] = [
  { value: "title", label: "Full-Bleed Title", description: "Opening cover with deck title, subtitle, and metadata" },
  { value: "minimal_title", label: "Minimal Title", description: "Clean editorial title cover with generous whitespace" },
  { value: "section_divider", label: "Section Divider", description: "High-contrast chapter transition slide" },
  { value: "introduction", label: "Introduction", description: "Context framing with key focus pillars" },
  { value: "text_image", label: "Text & Image", description: "Structured narrative paired with visual media" },
  { value: "image_led", label: "Image-Led Explanation", description: "Visual-first layout with concise caption & insight" },
  { value: "two_column", label: "Two-Column Explanation", description: "Balanced dual-column analytical breakdown" },
  { value: "two_column_comparison", label: "Comparison", description: "Side-by-side contrast or trade-off analysis" },
  { value: "three_column_cards", label: "Three-Column Cards", description: "Three structured concept or feature cards" },
  { value: "infographic", label: "Full-Width Infographic", description: "Visual multi-node concept synthesis" },
  { value: "process_diagram", label: "Process Flow", description: "Sequential steps, pipeline, or workflow stages" },
  { value: "timeline", label: "Timeline", description: "Chronological milestones and historical progression" },
  { value: "architecture_diagram", label: "Architecture Diagram", description: "System, neural, or software architecture visual" },
  { value: "technical_diagram", label: "Technical Diagram", description: "Detailed conceptual map, decision tree, or network visual" },
  { value: "data_visualization", label: "Data Visualization", description: "Multi-format research chart with axis context" },
  { value: "bar_chart", label: "Bar Chart", description: "Categorical quantitative comparison" },
  { value: "line_chart", label: "Line Chart", description: "Time-series or continuous trend analysis" },
  { value: "pie_chart", label: "Pie / Share Chart", description: "Proportional share or composition breakdown" },
  { value: "statistical_dashboard", label: "Statistical Highlight", description: "KPI metric cards with sourced figures" },
  { value: "case_study", label: "Case Study", description: "Real-world example with challenge, action, and impact" },
  { value: "quote", label: "Quote Slide", description: "Authoritative statement or key insight callout" },
  { value: "conclusion", label: "Conclusion", description: "Key takeaways and strategic next steps" },
  { value: "references", label: "References", description: "Formatted bibliography with verified source URLs" },
];

export interface VerifiedClaim {
  claim: string;
  statistic?: string;
  unit?: string;
  year?: string;
  isEstimate: boolean;
  sourceKey: string;
  confidence: "high" | "medium";
}

export interface ResearchSource {
  id?: string;
  sourceKey: string; // e.g., "S1", "S2"
  sourceUrl: string;
  sourceTitle: string;
  publisher: string;
  authorityTier: AuthorityTier;
  credibilityScore: number; // 0..1
  publicationDate: string | null;
  accessDate: string;
  relevantInformation: string;
  verifiedClaims: VerifiedClaim[];
}

export interface SlideStatistic {
  label: string;
  value: string;
  delta?: string;
  context?: string;
  sourceKey?: string;
  isEstimate?: boolean;
}

export type ChartType =
  | "bar"
  | "horizontal_bar"
  | "line"
  | "pie"
  | "doughnut"
  | "area"
  | "scatter"
  | "radar";

export interface ChartDataset {
  label: string;
  data: number[];
  color?: string;
}

export interface ChartSpec {
  type: ChartType;
  title: string;
  unit?: string;
  xAxisLabel?: string;
  yAxisLabel?: string;
  labels: string[];
  datasets: ChartDataset[];
  sourceKey?: string;
}

export interface TimelineItem {
  date: string;
  title: string;
  description: string;
}

export interface ProcessStep {
  stepNumber: number;
  title: string;
  description: string;
}

export interface ComparisonColumn {
  heading: string;
  points: string[];
}

export interface SlideCardItem {
  title: string;
  subtitle?: string;
  body: string;
  metric?: string;
  icon?: string;
}

export type DiagramEngineType = "mermaid" | "excalidraw" | "d2" | "svg";

export type DiagramCategory =
  | "flowchart"
  | "process"
  | "architecture"
  | "mind_map"
  | "concept_map"
  | "timeline"
  | "comparison"
  | "hierarchy"
  | "network"
  | "decision_tree"
  | "cycle"
  | "infographic"
  | "technical_illustration";

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  group?: string;
  shape?: "rect" | "rounded" | "pill" | "diamond" | "circle" | "database";
  color?: string;
  x?: number;
  y?: number;
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
  style?: "solid" | "dashed" | "bidirectional";
}

export interface DiagramSpec {
  id?: string;
  engine: DiagramEngineType;
  diagramType: DiagramCategory;
  title: string;
  caption?: string;
  source: string; // Mermaid DSL, D2 DSL, Excalidraw JSON string, or SVG markup
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  direction?: "LR" | "TB";
  themeColors?: {
    primary?: string;
    secondary?: string;
    background?: string;
    text?: string;
  };
  svg?: string; // Rendered high-resolution SVG
  width?: number;
  height?: number;
  validationStatus?: "valid" | "repaired" | "fallback";
  validationNotes?: string;
}

export interface ImageSuggestion {
  query: string;
  caption: string;
  imageUrl?: string;
  altText?: string;
  provider?: "unsplash" | "wikimedia" | "svg_illustration" | "upload" | "custom";
  attribution?: string;
  attributionUrl?: string;
  svgMarkup?: string;
  aspectRatio?: "16:9" | "4:3" | "1:1";
}

export interface SlideStyleOverrides {
  backgroundColor?: string;
  primaryColor?: string;
  secondaryColor?: string;
  textColor?: string;
  fontFamily?: string;
}

export interface LayoutScoreBreakdown {
  overall: number;
  visualBalance: number;
  readability: number;
  contentDensity: number;
  diagramVisibility: number;
  alignment: number;
  whitespace: number;
  colorContrast: number;
  warnings: string[];
}

export interface SlideContent {
  id?: string;
  slideNumber: number;
  title: string;
  subtitle?: string;
  sectionLabel?: string;
  centralMessage?: string;
  mainContent: string;
  bulletPoints: string[];
  statistics: SlideStatistic[];
  imageSuggestion?: ImageSuggestion;
  diagramSpec?: DiagramSpec;
  chartSpec?: ChartSpec;
  timelineItems?: TimelineItem[];
  processSteps?: ProcessStep[];
  comparisonColumns?: ComparisonColumn[];
  cards?: SlideCardItem[];
  quoteText?: string;
  quoteAuthor?: string;
  caseStudy?: {
    organization: string;
    challenge: string;
    solution: string;
    outcome: string;
  };
  visualArrangement?: "media_right" | "media_left" | "media_top" | "full_visual";
  layoutType: SlideLayoutType;
  layoutScore?: LayoutScoreBreakdown;
  sourceKeys: string[];
  speakerNotes: string;
  styleOverrides?: SlideStyleOverrides;
}

export interface TopicAnalysis {
  mainTopic: string;
  subtopics: string[];
  complexity: "introductory" | "intermediate" | "advanced" | "expert";
  intendedAudience: string;
  learningObjectives: string[];
  presentationPurpose: string;
  requiredTechnicalDepth: string;
  recommendedVisualDomains: string[];
}

export interface StorylineNode {
  order: number;
  sectionTitle: string;
  pedagogicalGoal: string;
  dependsOn: string[];
  recommendedVisualType: "diagram" | "chart" | "image" | "comparison" | "timeline" | "cards" | "narrative";
  keyConcepts: string[];
}

export interface StorylineArchitecture {
  narrativeArc: string;
  audienceTakeaway: string;
  prerequisites: string[];
  sequence: StorylineNode[];
  conclusionStrategy: string;
}

export interface OutlineSlide {
  slideNumber: number;
  title: string;
  layoutType: SlideLayoutType;
  centralMessage?: string;
  keyPoints: string[];
  sourceKeys: string[];
  suggestedDataPoint?: string;
  suggestedVisualType?: DiagramCategory | ChartType | "photo" | "cards" | "none";
  recommendedDiagramEngine?: DiagramEngineType;
}

export interface PresentationOutline {
  title: string;
  subtitle: string;
  executiveSummary: string;
  topicAnalysis?: TopicAnalysis;
  storyline?: StorylineArchitecture;
  slides: OutlineSlide[];
  keyStatistics: SlideStatistic[];
  conflictingFindings?: string[];
}

export interface QualityIssue {
  slideNumber: number;
  category: "content" | "visual" | "presentation" | "technical";
  severity: "info" | "warning" | "critical";
  message: string;
  autoRepaired?: boolean;
}

export interface QualityReport {
  overallScore: number;
  passed: boolean;
  categoryScores: {
    content: number;
    visual: number;
    presentation: number;
    technical: number;
  };
  issues: QualityIssue[];
  repairedSlideNumbers: number[];
  evaluatedAt: string;
}

export type AIProviderName = "gemini" | "groq" | "openrouter" | "ollama";

export type AITaskType =
  | "research_planning"
  | "content_generation"
  | "content_verification"
  | "diagram_planning"
  | "quality_review"
  | "fast_rewriting"
  | "visual_planning";

export type ModelCapability =
  | "reasoning"
  | "writing"
  | "json_structured"
  | "fast_inference"
  | "verification"
  | "vision"
  | "long_context";

export interface AIModelEntry {
  id?: string;
  provider: AIProviderName;
  modelId: string;
  displayName: string;
  enabled: boolean;
  capabilities: ModelCapability[];
  contextWindow: number;
  supportedOutputFormats: ("text" | "json" | "streaming")[];
  rateLimitRpm?: number | null;
  rateLimitTpm?: number | null;
  freeTierEligible: boolean;
  availabilityStatus: "available" | "rate_limited" | "unavailable" | "unknown";
  taskRoles: AITaskType[];
  isPrimaryFor: AITaskType[];
  fallbackPriority: number;
  lastCheckedAt?: string | null;
}

export interface AIProviderExecutionRecord {
  task: AITaskType;
  provider: AIProviderName;
  modelId: string;
  wasFallback: boolean;
  fallbackReason?: string;
  latencyMs: number;
}

export interface GenerationMetadata {
  modelsUsed: AIProviderExecutionRecord[];
  fallbacksTriggered: number;
  researchSourceCount: number;
  diagramsGenerated: number;
  chartsGenerated: number;
  imagesResolved: number;
  durationMs: number;
  warnings: string[];
}

export interface VisualAssetRecord {
  id: string;
  userId?: string;
  presentationId?: string;
  assetType: "diagram" | "chart" | "image" | "svg_illustration";
  title: string;
  engine?: string;
  specJson: Record<string, unknown>;
  previewSvg?: string;
  imageUrl?: string;
  createdAt?: string;
}

export interface PresentationCustomization {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  language: string;
  audienceLevel: AudienceLevel;
  contentDensity: ContentDensity;
  imageUsage: ImageUsage;
  chartUsage: ChartUsage;
  citationStyle: CitationStyle;
  includeReferencesSlide: boolean;
  includeSpeakerNotes: boolean;
}

export interface PresentationConfigInput {
  topic: string;
  description?: string;
  additionalInstructions?: string;
  referenceUrl?: string;
  uploadedDocumentText?: string;
  uploadedDocumentName?: string;
  presentationType: PresentationType;
  slideCount: number;
  templateId: string;
  customization: PresentationCustomization;
  researchDepth: ResearchDepth;
}

export interface PresentationRecord {
  id: string;
  userId: string;
  title: string;
  topic: string;
  description?: string | null;
  presentationType: PresentationType;
  slideCount: number;
  templateId: string;
  language: string;
  researchDepth: ResearchDepth;
  customization: PresentationCustomization;
  outlineJson?: PresentationOutline | null;
  topicAnalysisJson?: TopicAnalysis | null;
  storylineJson?: StorylineArchitecture | null;
  qualityReportJson?: QualityReport | null;
  generationMetadataJson?: GenerationMetadata | null;
  status: "draft" | "researching" | "outline_ready" | "generating" | "ready" | "failed";
  createdAt: string;
  updatedAt: string;
  slides: SlideContent[];
  researchSources: ResearchSource[];
}

export type ResearchProgressStage =
  | "understanding_topic"
  | "searching_sources"
  | "analysing_information"
  | "organising_content"
  | "writing_slides"
  | "planning_visuals"
  | "generating_diagrams"
  | "designing_slides"
  | "quality_assurance"
  | "preparing_downloads";

export interface ResearchProgressEvent {
  stage: ResearchProgressStage;
  stepNumber: string;
  label: string;
  detail: string;
  status: "active" | "completed" | "error";
  sourcesFound?: number;
  slidesCompleted?: number;
  totalSlides?: number;
  diagramsGenerated?: number;
  qualityScore?: number;
  providerUsed?: string;
  modelUsed?: string;
  fallbackNotice?: string;
}
