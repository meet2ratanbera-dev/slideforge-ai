"use client";

import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  Cpu,
  ExternalLink,
  FileCheck2,
  Globe2,
  Layers,
  ListTree,
  Presentation,
} from "lucide-react";
import { GlassSurface } from "@/components/ui/glass";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { DiagramRenderer } from "@/components/slides/diagram-renderer";
import { SAMPLE_PRESENTATIONS } from "@/components/slides/sample-decks";
import { cn } from "@/lib/utils";

type HeroStageId = "research" | "structure" | "diagrams" | "data" | "slides";

const DECK = SAMPLE_PRESENTATIONS[0];

const HERO_STAGES: {
  id: HeroStageId;
  step: string;
  label: string;
  summary: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: "research",
    step: "01",
    label: "Research Information",
    summary: "Authoritative .gov, peer-reviewed journals & dated statistics ranked by credibility.",
    icon: Globe2,
  },
  {
    id: "structure",
    step: "02",
    label: "Structured Content",
    summary: "Storyline architecture maps claims into clear slide roles without repetition.",
    icon: ListTree,
  },
  {
    id: "diagrams",
    step: "03",
    label: "Diagrams",
    summary: "System relationships rendered cleanly with D2, Mermaid, Excalidraw & SVG.",
    icon: Cpu,
  },
  {
    id: "data",
    step: "04",
    label: "Data Visualizations",
    summary: "Source-linked figures converted into editorial charts with axis context.",
    icon: BarChart3,
  },
  {
    id: "slides",
    step: "05",
    label: "Finished Slides",
    summary: "Complete 16:9 composition ready for inline studio editing and PPTX/PDF export.",
    icon: Presentation,
  },
];

export function HeroInteractivePreview() {
  const [activeStage, setActiveStage] = React.useState<HeroStageId>("slides");
  const prefersReducedMotion = useReducedMotion();

  const diagramSlide = DECK.slides[1];
  const chartSlide = DECK.slides[2];
  const finalSlide = DECK.slides[3];

  return (
    <div className="mx-auto mt-14 max-w-6xl text-left">
      <GlassSurface variant="default" className="overflow-hidden rounded-[22px]">
        {/* Top Pipeline Step Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-muted/60 px-3 py-2.5 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Presentation transformation stages">
            {HERO_STAGES.map((stage) => {
              const Icon = stage.icon;
              const active = stage.id === activeStage;
              return (
                <button
                  key={stage.id}
                  type="button"
                  role="tab"
                  suppressHydrationWarning
                  aria-selected={active}
                  onClick={() => setActiveStage(stage.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                    active
                      ? "bg-gradient-to-r from-[#536DFE] to-[#6E64FA] text-white shadow-[0_4px_14px_rgba(83,109,254,0.28)]"
                      : "text-muted hover:bg-surface hover:text-foreground"
                  )}
                >
                  <span className="font-mono text-[10px] opacity-80">{stage.step}</span>
                  <Icon className="h-3.5 w-3.5" />
                  <span>{stage.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 font-mono text-[11px] text-secondary lg:flex">
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>Topic: {DECK.title}</span>
          </div>
        </div>

        {/* Stage Output Viewport */}
        <div className="grid lg:grid-cols-12">
          {/* Left Narrative Rail */}
          <div className="min-w-0 flex flex-col justify-between border-b border-border bg-surface/45 p-5 lg:col-span-4 lg:border-b-0 lg:border-r">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-primary">
                Transformation Stage {HERO_STAGES.find((s) => s.id === activeStage)?.step}
              </span>
              <h3 className="mt-2 font-display text-lg font-semibold text-foreground">
                {HERO_STAGES.find((s) => s.id === activeStage)?.label}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {HERO_STAGES.find((s) => s.id === activeStage)?.summary}
              </p>

              <div className="mt-5 space-y-2 border-t border-border pt-4">
                <p className="font-mono text-[10px] uppercase tracking-wider text-muted">
                  Active Pipeline Signals
                </p>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Verified Sources</span>
                  <span className="font-mono font-semibold text-foreground">
                    {DECK.sources.length} authorities
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Design System</span>
                  <span className="font-mono font-semibold text-foreground">{DECK.templateId}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted">Native Outputs</span>
                  <span className="font-mono font-semibold text-secondary">.pptx · .pdf · .png</span>
                </div>
              </div>
            </div>

            <div className="mt-6 flex items-center gap-2 rounded-lg border border-border bg-surface-muted/60 px-3 py-2 text-xs text-muted">
              <Layers className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Click any stage above to inspect the live transformation.</span>
            </div>
          </div>

          {/* Right Stage Canvas */}
          <div className="min-w-0 bg-surface-muted/40 p-4 sm:p-6 lg:col-span-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStage}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
              >
                {activeStage === "research" && (
                  <div className="space-y-3 rounded-lg border border-border bg-surface p-5">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                        Retrieved &amp; Ranked Evidence Ledger
                      </span>
                      <span className="rounded bg-secondary/15 px-2 py-0.5 font-mono text-[11px] font-medium text-secondary">
                        Credibility ≥ 92%
                      </span>
                    </div>
                    {DECK.sources.map((src) => (
                      <div
                        key={src.sourceKey}
                        className="rounded-lg border border-border bg-surface-muted/40 p-3.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="rounded bg-primary/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
                              [{src.sourceKey}]
                            </span>
                            <span className="text-xs font-semibold text-foreground">
                              {src.publisher}
                            </span>
                            <span className="font-mono text-[11px] uppercase text-secondary">
                              {src.authorityTier.replace("_", " ")}
                            </span>
                          </div>
                          <span className="font-mono text-[11px] text-muted">
                            {src.publicationDate || "Dated"} · Score {Math.round(src.credibilityScore * 100)}%
                          </span>
                        </div>
                        <a
                          href={src.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-sm font-medium text-foreground hover:text-primary"
                        >
                          <span>{src.sourceTitle}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          {src.relevantInformation}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {activeStage === "structure" && (
                  <div className="rounded-lg border border-border bg-surface p-5">
                    <div className="flex items-center justify-between border-b border-border pb-3">
                      <span className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground">
                        Editorial Storyline Architecture ({DECK.slides.length} Slides)
                      </span>
                      <span className="font-mono text-[11px] text-muted">Editable Outline</span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {DECK.slides.map((sl) => (
                        <div
                          key={sl.slideNumber}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-surface-muted/35 px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="font-mono text-xs font-semibold text-primary">
                              0{sl.slideNumber}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {sl.title}
                              </p>
                              <p className="truncate text-xs text-muted">
                                {sl.subtitle || sl.mainContent || "Structured section"}
                              </p>
                            </div>
                          </div>
                          <span className="rounded border border-border bg-surface px-2 py-0.5 font-mono text-[11px] text-muted">
                            {sl.layoutType}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStage === "diagrams" && diagramSlide.diagramSpec && (
                  <div className="rounded-lg border border-border bg-surface p-4">
                    <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          {diagramSlide.diagramSpec.title}
                        </p>
                        <p className="font-mono text-[11px] text-muted">
                          Engine: {diagramSlide.diagramSpec.engine.toUpperCase()} · Category:{" "}
                          {diagramSlide.diagramSpec.diagramType}
                        </p>
                      </div>
                      <span className="rounded bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
                        Editable Shapes in PPTX
                      </span>
                    </div>
                    <div className="h-[300px] w-full overflow-hidden rounded-lg border border-border bg-[#F8F8F5] p-2">
                      <DiagramRenderer spec={diagramSlide.diagramSpec} />
                    </div>
                  </div>
                )}

                {activeStage === "data" && (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <SlideCanvas
                      slide={chartSlide}
                      totalSlides={DECK.slides.length}
                      templateId={DECK.templateId}
                      sources={DECK.sources}
                    />
                  </div>
                )}

                {activeStage === "slides" && (
                  <div className="overflow-hidden rounded-lg border border-border">
                    <SlideCanvas
                      slide={finalSlide}
                      totalSlides={DECK.slides.length}
                      templateId={DECK.templateId}
                      sources={DECK.sources}
                    />
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </GlassSurface>
    </div>
  );
}
