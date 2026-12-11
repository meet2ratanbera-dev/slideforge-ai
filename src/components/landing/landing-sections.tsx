"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Columns2,
  Cpu,
  FileArchive,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  GitBranch,
  Globe2,
  Layers,
  ListTree,
  Network,
  PenTool,
  Presentation,
  Sparkles,
  X,
} from "lucide-react";
import { SAMPLE_PRESENTATIONS } from "@/components/slides/sample-decks";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { DiagramRenderer } from "@/components/slides/diagram-renderer";
import { StickyWorkflowShowcase } from "@/components/landing/sticky-showcase";
import { HorizontalTemplateGallery } from "@/components/landing/template-gallery";
import { BeforeAfterDemo } from "@/components/landing/before-after-demo";
import { PricingSection } from "@/components/pricing/pricing-section";
import {
  AnimatedCounter,
  ParallaxLayer,
  RevealBlock,
} from "@/components/motion/scroll-primitives";
import { GlassSurface } from "@/components/ui/glass";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";
import { buildDiagramSpec } from "@/lib/visuals/diagram-engine";

const FLOWCHART_DEMO = buildDiagramSpec({
  diagramType: "flowchart",
  engine: "mermaid",
  title: "Evidence Synthesis Pipeline",
  nodes: [
    { id: "q", label: "Topic Query", shape: "pill" },
    { id: "r", label: "Source Rank", shape: "rounded" },
    { id: "v", label: "Claim Check", shape: "diamond" },
    { id: "s", label: "Slide Layout", shape: "rounded" },
  ],
  edges: [
    { from: "q", to: "r", label: "Search" },
    { from: "r", to: "v", label: "Extract" },
    { from: "v", to: "s", label: "Cite" },
  ],
  themeColors: { primary: "#536DFE", secondary: "#79A99C", surface: "#FFFFFF", text: "#17191D" },
});

const VISUAL_TYPES = [
  {
    id: "architecture",
    label: "Architecture Diagrams",
    subtitle: "D2 engine · System layers & data flows",
    icon: Cpu,
  },
  {
    id: "flowchart",
    label: "Flowcharts",
    subtitle: "Mermaid.js · Decision trees & pipelines",
    icon: GitBranch,
  },
  {
    id: "timeline",
    label: "Timelines",
    subtitle: "Chronological milestones & roadmaps",
    icon: Clock,
  },
  {
    id: "infographic",
    label: "Infographics",
    subtitle: "Custom SVG · Cycles, flywheels & hubs",
    icon: Network,
  },
  {
    id: "charts",
    label: "Data Visualizations",
    subtitle: "Recharts · Bar, line, area, scatter & radar",
    icon: BarChart3,
  },
  {
    id: "comparison",
    label: "Comparison Diagrams",
    subtitle: "Structured dual-column trade-off matrices",
    icon: Columns2,
  },
] as const;

type VisualTypeId = (typeof VISUAL_TYPES)[number]["id"];

const EDITOR_DECK = SAMPLE_PRESENTATIONS[0];
const EDITOR_THEMES = [
  { id: "swiss-editorial", label: "Swiss Editorial" },
  { id: "midnight-technology", label: "Midnight Tech" },
  { id: "academic-research", label: "Academic" },
  { id: "consulting-style", label: "Consulting" },
];

export function LandingSections({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeVisual, setActiveVisual] = React.useState<VisualTypeId>("architecture");
  const [editorSlideIdx, setEditorSlideIdx] = React.useState(1);
  const [editorTheme, setEditorTheme] = React.useState("swiss-editorial");

  const editorSlide = EDITOR_DECK.slides[editorSlideIdx] || EDITOR_DECK.slides[0];

  return (
    <>
      {/* SECTION 2: TRUSTED RESEARCH & INTELLIGENT CREATION */}
      <section id="product" className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealBlock variant="mask" className="max-w-3xl">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Verified Intelligence
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Built on real research—not{" "}
              <span className="font-editorial italic font-normal text-primary">
                fabricated
              </span>{" "}
              slide filler.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted">
              Ordinary slide generators guess numbers and wrap generic paragraphs in rigid boxes. Slyvora retrieves primary sources first, verifies every metric, and picks the visual format that fits your argument.
            </p>
          </RevealBlock>

          {/* Ordinary AI vs Slyvora Contrast */}
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            <RevealBlock delay={0.05}>
              <GlassSurface variant="subtle" className="h-full rounded-[20px] p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <h3 className="font-display text-lg font-semibold text-muted">
                    Ordinary AI Slide Tools
                  </h3>
                  <span className="rounded-md bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-muted">
                    Unverified
                  </span>
                </div>
                <ul className="mt-5 space-y-3.5 text-sm text-muted">
                  {[
                    "Generates plausible-sounding but unverified statistics from memory",
                    "Repeats identical 4-bullet templates across every slide",
                    "Lacks live web search, institutional ranking, or publication dates",
                    "Exports flat screenshots or broken shapes into PowerPoint",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-destructive/80" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </GlassSurface>
            </RevealBlock>

            <RevealBlock delay={0.12}>
              <GlassSurface variant="elevated" selected spotlight className="h-full rounded-[20px] p-6 sm:p-8">
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    Slyvora Research Engine
                  </h3>
                  <span className="rounded-md bg-secondary/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-secondary">
                    Evidence-Grounded
                  </span>
                </div>
                <ul className="mt-5 space-y-3.5 text-sm text-foreground">
                  {[
                    "Executes parallel web queries and ranks .gov, .edu, and peer-reviewed journals",
                    "Links every statistic and chart series to stored source URLs & dates",
                    "Selects across 23 editorial layouts, 4 diagram engines, and 8 chart types",
                    "Exports native editable PowerPoint (.pptx) shapes and vector PDFs",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </GlassSurface>
            </RevealBlock>
          </div>

          {/* Genuine Platform Capability Counters (Real codebase counts) */}
          <div className="mt-10 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { value: 23, label: "Intelligent Slide Layouts", sub: "From title covers to dashboards" },
              { value: 10, label: "Curated Design Systems", sub: "Mapped across web, PPTX & PDF" },
              { value: 4, label: "Diagram Engines", sub: "D2, Mermaid, Excalidraw & SVG" },
              { value: 8, label: "Native Chart Formats", sub: "Bar, line, area, radar & more" },
            ].map((metric, idx) => (
              <RevealBlock key={metric.label} delay={idx * 0.06}>
                <GlassSurface variant="subtle" interactive className="h-full rounded-[18px] p-5">
                  <AnimatedCounter
                    value={metric.value}
                    className="font-display text-3xl font-bold text-foreground sm:text-4xl"
                  />
                  <p className="mt-1.5 text-sm font-semibold text-foreground">{metric.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{metric.sub}</p>
                </GlassSurface>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: HOW SLYVORA WORKS (01 - 04) */}
      <section id="how-it-works" className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealBlock className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary">
              Four-Stage Architecture
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              How Slyvora works
            </h2>
            <p className="mt-2.5 text-base text-muted">
              A transparent, multi-stage workflow engineered for researchers, analysts, students, and executive teams.
            </p>
          </RevealBlock>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                title: "Research",
                desc: "Queries authoritative domains via Tavily, parses uploaded PDF/DOCX briefs, and scores source credibility.",
                icon: Globe2,
              },
              {
                num: "02",
                title: "Structure",
                desc: "Synthesizes a logical storyline outline with clear slide roles and citations you can edit before rendering.",
                icon: ListTree,
              },
              {
                num: "03",
                title: "Visualize",
                desc: "Converts complex relationships into D2, Mermaid, Excalidraw, or SVG diagrams alongside Recharts visuals.",
                icon: Layers,
              },
              {
                num: "04",
                title: "Present",
                desc: "Polish inline inside the 3-pane Studio Editor, present full-screen, or export native .pptx and vector .pdf.",
                icon: Presentation,
              },
            ].map((item, idx) => (
              <RevealBlock key={item.num} delay={idx * 0.08}>
                <GlassSurface
                  variant="default"
                  interactive
                  spotlight
                  className="group relative flex h-full flex-col rounded-[20px] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-primary">
                      {item.num}
                    </span>
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-gradient-to-r group-hover:from-[#536DFE] group-hover:to-[#8B5CF6] group-hover:text-white">
                      <item.icon className="h-4 w-4" />
                    </div>
                  </div>
                  <h3 className="mt-6 font-display text-xl font-semibold text-foreground">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
                </GlassSurface>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: STICKY AI WORKFLOW DEMONSTRATION */}
      <StickyWorkflowShowcase />

      {/* SECTION 5: VISUAL INTELLIGENCE SHOWCASE */}
      <section id="features" className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <RevealBlock className="max-w-2xl">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
                Visual Intelligence
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                Every concept rendered in its sharpest visual form
              </h2>
              <p className="mt-2.5 text-base text-muted">
                Instead of cramming technical ideas into bullet lists, Slyvora plans and validates native diagrams and charts tailored to each slide.
              </p>
            </RevealBlock>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            {/* Visual Type Selector */}
            <div className="min-w-0 space-y-2.5 lg:col-span-4">
              {VISUAL_TYPES.map((vt) => {
                const Icon = vt.icon;
                const active = activeVisual === vt.id;
                return (
                  <button
                    key={vt.id}
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setActiveVisual(vt.id)}
                    className={cn(
                      "flex w-full items-center gap-3.5 rounded-[16px] border p-4 text-left transition-all cursor-pointer",
                      active
                        ? "glass-surface-elevated glass-selected"
                        : "glass-surface-subtle hover:border-primary/40"
                    )}
                  >
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors",
                        active
                          ? "bg-gradient-to-r from-[#536DFE] to-[#8B5CF6] text-white"
                          : "bg-surface text-muted border border-border"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm font-semibold text-foreground">
                        {vt.label}
                      </p>
                      <p className="truncate text-xs text-muted">{vt.subtitle}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Rendered Visual Output */}
            <ParallaxLayer offset={14} className="min-w-0 lg:col-span-8">
              <GlassSurface variant="default" className="overflow-hidden rounded-[22px] p-3 sm:p-5">
                {activeVisual === "architecture" && (
                  <SlideCanvas
                    slide={SAMPLE_PRESENTATIONS[0].slides[1]}
                    totalSlides={SAMPLE_PRESENTATIONS[0].slides.length}
                    templateId={SAMPLE_PRESENTATIONS[0].templateId}
                    sources={SAMPLE_PRESENTATIONS[0].sources}
                  />
                )}

                {activeVisual === "flowchart" && (
                  <div className="rounded-lg border border-border bg-surface p-5">
                    <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
                      <div>
                        <p className="font-display text-base font-semibold text-foreground">
                          {FLOWCHART_DEMO.title}
                        </p>
                        <p className="font-mono text-xs text-muted">
                          Mermaid.js Flowchart · Auto-validated node graph
                        </p>
                      </div>
                      <span className="rounded bg-secondary/15 px-2 py-0.5 font-mono text-[11px] font-medium text-secondary">
                        {FLOWCHART_DEMO.validationStatus}
                      </span>
                    </div>
                    <div className="h-[320px] rounded-lg border border-border bg-[#F8F8F5] p-3">
                      <DiagramRenderer spec={FLOWCHART_DEMO} />
                    </div>
                  </div>
                )}

                {activeVisual === "timeline" && (
                  <SlideCanvas
                    slide={SAMPLE_PRESENTATIONS[1].slides[2]}
                    totalSlides={SAMPLE_PRESENTATIONS[1].slides.length}
                    templateId={SAMPLE_PRESENTATIONS[1].templateId}
                    sources={SAMPLE_PRESENTATIONS[1].sources}
                  />
                )}

                {activeVisual === "infographic" && (
                  <SlideCanvas
                    slide={SAMPLE_PRESENTATIONS[0].slides[3]}
                    totalSlides={SAMPLE_PRESENTATIONS[0].slides.length}
                    templateId={SAMPLE_PRESENTATIONS[0].templateId}
                    sources={SAMPLE_PRESENTATIONS[0].sources}
                  />
                )}

                {activeVisual === "charts" && (
                  <SlideCanvas
                    slide={SAMPLE_PRESENTATIONS[0].slides[2]}
                    totalSlides={SAMPLE_PRESENTATIONS[0].slides.length}
                    templateId={SAMPLE_PRESENTATIONS[0].templateId}
                    sources={SAMPLE_PRESENTATIONS[0].sources}
                  />
                )}

                {activeVisual === "comparison" && (
                  <SlideCanvas
                    templateId="swiss-editorial"
                    totalSlides={8}
                    sources={SAMPLE_PRESENTATIONS[0].sources}
                    slide={{
                      slideNumber: 4,
                      title: "Centralized vs. Federated Clinical AI",
                      subtitle: "Architectural & governance trade-offs",
                      mainContent: "",
                      bulletPoints: [],
                      statistics: [],
                      comparisonColumns: [
                        {
                          heading: "Centralized Inference",
                          points: [
                            "Single high-throughput GPU cluster",
                            "Simplified model versioning & audit logs",
                            "Requires de-identified DICOM egress",
                          ],
                        },
                        {
                          heading: "Federated Edge Deployment",
                          points: [
                            "Patient data never leaves hospital PACS",
                            "Sub-second triage latency at point of care",
                            "Resilient to external WAN outages",
                          ],
                        },
                      ],
                      layoutType: "two_column_comparison",
                      sourceKeys: ["S1"],
                      speakerNotes: "",
                    }}
                  />
                )}
              </GlassSurface>
            </ParallaxLayer>
          </div>
        </div>
      </section>

      {/* SECTION 6: HORIZONTAL PRESENTATION TEMPLATE GALLERY */}
      <HorizontalTemplateGallery isAuthenticated={isAuthenticated} />

      {/* SECTION 7: INTERACTIVE BEFORE-AND-AFTER DEMONSTRATION */}
      <BeforeAfterDemo />

      {/* SECTION 8: PROFESSIONAL PRESENTATION EDITOR SHOWCASE */}
      <section className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <RevealBlock className="max-w-2xl">
              <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary">
                Studio Workspace
              </span>
              <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                A dedicated 3-pane studio built for precision editing
              </h2>
              <p className="mt-2.5 text-base text-muted">
                Drag slides to reorder, edit copy inline, switch themes or diagram engines, inspect QA scores, and run 11 targeted AI slide refinements.
              </p>
            </RevealBlock>

            <Button asChild>
              <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
                Open Studio Workflow <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          {/* Interactive Miniature 3-Pane Studio Mock */}
          <GlassSurface variant="default" className="mt-10 overflow-hidden rounded-[22px]">
            {/* Top Editor Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-muted/50 px-4 py-2.5">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-secondary" />
                <span className="font-ui text-xs font-semibold text-foreground">
                  {EDITOR_DECK.title}
                </span>
                <span className="font-mono text-[11px] text-muted">· Autosaved</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {EDITOR_THEMES.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setEditorTheme(th.id)}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                      editorTheme === th.id
                        ? "bg-gradient-to-r from-[#536DFE] to-[#6E64FA] text-white"
                        : "glass-surface-subtle text-muted hover:text-foreground"
                    )}
                  >
                    {th.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid lg:grid-cols-12">
              {/* Left Thumbnails */}
              <div className="flex gap-2 overflow-x-auto border-b border-border bg-surface-muted/35 p-3 lg:col-span-2 lg:flex-col lg:border-b-0 lg:border-r">
                {EDITOR_DECK.slides.slice(0, 4).map((sl, idx) => (
                  <button
                    key={sl.slideNumber}
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setEditorSlideIdx(idx)}
                    className={cn(
                      "w-36 shrink-0 rounded-xl border p-2 text-left transition-all cursor-pointer lg:w-full",
                      editorSlideIdx === idx
                        ? "glass-surface glass-selected"
                        : "glass-surface-subtle hover:border-primary/40"
                    )}
                  >
                    <span className="font-mono text-[10px] font-semibold text-primary">
                      0{sl.slideNumber}
                    </span>
                    <p className="mt-0.5 truncate text-xs font-medium text-foreground">
                      {sl.title}
                    </p>
                    <p className="truncate font-mono text-[10px] text-muted">
                      {sl.layoutType}
                    </p>
                  </button>
                ))}
              </div>

              {/* Center Canvas */}
              <div className="min-w-0 bg-surface-muted/30 p-4 sm:p-6 lg:col-span-7">
                <div className="overflow-hidden rounded-xl border border-border shadow-xs">
                  <SlideCanvas
                    slide={editorSlide}
                    totalSlides={EDITOR_DECK.slides.length}
                    templateId={editorTheme}
                    sources={EDITOR_DECK.sources}
                  />
                </div>
              </div>

              {/* Right Inspector */}
              <div className="min-w-0 border-t border-border bg-surface/45 p-4 lg:col-span-3 lg:border-t-0 lg:border-l">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Inspector &amp; AI Tools
                </p>
                <div className="mt-3 space-y-3">
                  <div className="glass-surface-subtle rounded-xl p-3">
                    <p className="text-[11px] font-medium text-muted">Active Layout</p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-foreground">
                      {editorSlide.layoutType}
                    </p>
                  </div>
                  <div className="glass-surface-subtle rounded-xl p-3">
                    <p className="text-[11px] font-medium text-muted">Design System</p>
                    <p className="mt-0.5 font-mono text-xs font-semibold text-primary">
                      {editorTheme}
                    </p>
                  </div>
                  <div className="space-y-1.5 pt-1">
                    <p className="text-[11px] font-medium text-muted">AI Slide Assistant</p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {["Rewrite", "Simplify", "Expand", "Switch Diagram"].map((act) => (
                        <div
                          key={act}
                          className="glass-surface-subtle flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-foreground"
                        >
                          <PenTool className="h-3 w-3 text-primary" />
                          <span className="truncate">{act}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-secondary/30 bg-secondary/10 px-3 py-2 text-xs text-foreground">
                    <FileCheck2 className="h-4 w-4 shrink-0 text-secondary" />
                    <span>Undo/Redo &amp; Autosave active</span>
                  </div>
                </div>
              </div>
            </div>
          </GlassSurface>
        </div>
      </section>

      {/* SECTION 9: EXPORT CAPABILITIES */}
      <section className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <RevealBlock className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Unified Native Exports
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Take your deck anywhere—without flattened screenshots
            </h2>
            <p className="mt-2.5 text-base text-muted">
              Every deck exports directly from Slyvora&apos;s unified schema into native editable formats.
            </p>
          </RevealBlock>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                format: "PowerPoint (.pptx)",
                badge: "Editable Native Shapes",
                icon: FileSpreadsheet,
                accent: "text-primary bg-primary/10",
                points: [
                  "Real PowerPoint text boxes & master typography",
                  "Diagrams converted to native editable shapes & arrows",
                  "Native PowerPoint charts & full speaker notes",
                ],
              },
              {
                format: "Vector PDF (.pdf)",
                badge: "16:9 Print & Digital",
                icon: FileText,
                accent: "text-secondary bg-secondary/10",
                points: [
                  "Exact 16:9 widescreen vector geometry (960 × 540 pt)",
                  "Crisp typography and scalable diagram strokes",
                  "Clickable source citation hyperlinks in footers",
                ],
              },
              {
                format: "PNG Bundle (.png)",
                badge: "1920 × 1080 Slides",
                icon: FileArchive,
                accent: "text-foreground bg-surface-muted",
                points: [
                  "High-resolution 1080p PNG export packaged as a ZIP",
                  "Ready for social sharing, Notion embeds, or docs",
                  "Includes Markdown outline (.md) export option",
                ],
              },
            ].map((exp, idx) => (
              <RevealBlock key={exp.format} delay={idx * 0.08}>
                <GlassSurface
                  variant="default"
                  interactive
                  spotlight
                  className="flex h-full flex-col rounded-[20px] p-6"
                >
                  <div className="flex items-center justify-between">
                    <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", exp.accent)}>
                      <exp.icon className="h-5 w-5" />
                    </div>
                    <span className="glass-surface-subtle rounded-md px-2 py-0.5 font-mono text-[11px] text-muted">
                      {exp.badge}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-xl font-semibold text-foreground">
                    {exp.format}
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-sm text-muted">
                    {exp.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </GlassSurface>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 10: PRICING (INR) */}
      <section className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <PricingSection isAuthenticated={isAuthenticated} />
        </div>
      </section>

      {/* SECTION 11: FAQ */}
      <section id="faq" className="border-t border-border py-20 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary">
              Questions &amp; Answers
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground">
              Frequently Asked Questions
            </h2>
          </div>

          <GlassSurface variant="default" className="mt-8 rounded-[20px] px-6">
            <Accordion type="single" collapsible>
              <AccordionItem value="q1">
                <AccordionTrigger>
                  How does Slyvora avoid hallucinated statistics and fabricated citations?
                </AccordionTrigger>
                <AccordionContent>
                  Every presentation starts with a live multi-query search and extraction pipeline powered by Tavily. Slyvora ranks government (.gov), academic (.edu), and peer-reviewed sources first, extracts dated statistics, and attaches verifiable URLs to each slide. When numeric data is unavailable, Slyvora chooses a structured diagram or analytical layout instead of inventing numbers.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q2">
                <AccordionTrigger>
                  Are exported PowerPoint (.pptx) and PDF files truly editable?
                </AccordionTrigger>
                <AccordionContent>
                  Yes. Slyvora builds native PowerPoint slides with PptxGenJS—including editable text boxes, native charts, speaker notes, and vector-mapped diagram shapes. Vector PDFs are rendered at 16:9 using pdf-lib with crisp typography and clickable citation hyperlinks.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q3">
                <AccordionTrigger>
                  Can I upload PDFs, Word documents, or research papers?
                </AccordionTrigger>
                <AccordionContent>
                  Yes. You can upload PDF, DOCX, TXT, or Markdown files (up to 8 MB) or supply reference URLs right in the hero prompt or Step 1 of the Creation Wizard. Slyvora grounds the deck in your uploaded material alongside live web verification.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q4">
                <AccordionTrigger>
                  How does INR pricing work for Student, Pro, and Premium plans?
                </AccordionTrigger>
                <AccordionContent>
                  Slyvora offers transparent Indian Rupee plans: Free (₹0/month for 3 decks), Student (₹99/month or ₹999/year for 15 decks), Pro (₹299/month or ₹2,999/year for 50 decks), and Premium (₹599/month or ₹5,999/year for 120 decks). Modular INR billing integration is prepared so no charges occur while in preview mode.
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="q5">
                <AccordionTrigger>
                  Can I review and edit the outline before generating full slides?
                </AccordionTrigger>
                <AccordionContent>
                  Always. Before slides are designed, Slyvora presents an interactive outline where you can revise titles, adjust talking points, reorder slides, or change layout types before approving full generation.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </GlassSurface>
        </div>
      </section>

      {/* SECTION 12: PREMIUM FINAL CTA */}
      <section className="relative overflow-hidden border-t border-border py-20 text-foreground sm:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-80 w-[620px] -translate-x-1/2 rounded-full blur-[120px]"
          style={{
            background:
              "radial-gradient(circle, rgba(83,109,254,0.16) 0%, rgba(139,92,246,0.10) 45%, transparent 72%)",
          }}
        />
        <div className="relative mx-auto max-w-4xl px-4 text-center sm:px-6">
          <RevealBlock variant="mask">
            <GlassSurface variant="elevated" spotlight className="mx-auto max-w-3xl rounded-[24px] p-8 sm:p-12">
              <span className="font-mono text-xs uppercase tracking-[0.2em] text-secondary">
                Ready When You Are
              </span>
              <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
                Your next presentation deserves{" "}
                <span className="font-editorial italic font-normal text-secondary">
                  rigor and craft
                </span>
                .
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-muted">
                Go from a rough brief or research paper to an evidence-backed, diagram-rich deck in minutes—ready for PowerPoint, PDF, and the boardroom.
              </p>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <Button size="lg" asChild className="h-12 px-7 text-sm">
                  <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
                    <Sparkles className="h-4 w-4" />
                    <span>Create Your Presentation</span>
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="h-12 px-7 text-sm"
                >
                  <Link href="/templates">Explore Templates</Link>
                </Button>
              </div>
            </GlassSurface>
          </RevealBlock>
        </div>
      </section>
    </>
  );
}
