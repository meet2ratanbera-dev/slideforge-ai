"use client";

import * as React from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  Cpu,
  ExternalLink,
  Globe2,
  ListTree,
  Presentation,
} from "lucide-react";
import { SAMPLE_PRESENTATIONS } from "@/components/slides/sample-decks";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { DiagramRenderer } from "@/components/slides/diagram-renderer";
import { cn } from "@/lib/utils";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const DECK = SAMPLE_PRESENTATIONS[1]; // Grid Storage & Clean Energy Economics (Midnight Technology)
const DECK_ALT = SAMPLE_PRESENTATIONS[0]; // AI in Clinical Diagnostics

const STAGES = [
  {
    id: "research",
    step: "01",
    title: "Live Research Grounding",
    subtitle: "Authority ranking & dated evidence",
    description:
      "Before generating a single headline, Slyvora plans multi-angle queries, extracts full-page institutional sources, scores domain credibility, and isolates verified metrics.",
    icon: Globe2,
    tag: "Tavily + Credibility Scorer",
  },
  {
    id: "architecture",
    step: "02",
    title: "Content Architecture",
    subtitle: "Structured storyline & slide pacing",
    description:
      "Evidence is mapped into a disciplined narrative arc. Every slide receives one clear central message, matching layout type, and linked source keys—editable before generation.",
    icon: ListTree,
    tag: "Editable Outline Engine",
  },
  {
    id: "diagrams",
    step: "03",
    title: "Intelligent Diagrams",
    subtitle: "Concepts converted into visual structures",
    description:
      "Dense workflows, hierarchies, and system relationships are automatically transformed into D2 architectures, Mermaid flows, Excalidraw concept maps, or custom SVG visuals.",
    icon: Cpu,
    tag: "4 Diagram Engines",
  },
  {
    id: "data",
    step: "04",
    title: "Data Visualization",
    subtitle: "Source-linked charts without fabrication",
    description:
      "Verified quantitative tables become clean bar, line, area, scatter, radar, or share charts—with explicit units, axis context, and inline citations.",
    icon: BarChart3,
    tag: "8 Chart Formats",
  },
  {
    id: "completed",
    step: "05",
    title: "Completed Presentation",
    subtitle: "Studio-polished & export-ready",
    description:
      "All slides pass 7-dimension layout scoring and multi-stage QA before opening in the 3-pane Studio Editor for inline refinement and native PPTX/PDF export.",
    icon: Presentation,
    tag: "23 Layouts · Unified Export",
  },
] as const;

export function StickyWorkflowShowcase() {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const stepRefs = React.useRef<(HTMLDivElement | null)[]>([]);
  const [activeIdx, setActiveIdx] = React.useState(0);
  const prefersReducedMotion = useReducedMotion();

  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Use GSAP ScrollTrigger on desktop; clean IntersectionObserver fallback everywhere
    if (!prefersReducedMotion && window.innerWidth >= 1024) {
      const ctx = gsap.context(() => {
        stepRefs.current.forEach((el, idx) => {
          if (!el) return;
          ScrollTrigger.create({
            trigger: el,
            start: "top 52%",
            end: "bottom 48%",
            onEnter: () => setActiveIdx(idx),
            onEnterBack: () => setActiveIdx(idx),
          });
        });
      }, container);
      return () => ctx.revert();
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idx = Number(entry.target.getAttribute("data-step-index"));
            if (!Number.isNaN(idx)) setActiveIdx(idx);
          }
        }
      },
      { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 }
    );

    stepRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [prefersReducedMotion]);

  const activeStage = STAGES[activeIdx];
  const mindMapSlide = DECK.slides[1];
  const timelineSlide = DECK.slides[2];
  const chartSlide = DECK_ALT.slides[2];
  const coverSlide = DECK.slides[0];

  return (
    <section
      ref={containerRef}
      aria-labelledby="sticky-showcase-heading"
      className="relative overflow-clip border-t border-border py-20 text-foreground sm:py-28"
    >
      {/* Subtle Blue & Violet Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-10 h-96 w-96 rounded-full blur-[120px]"
        style={{ background: "radial-gradient(circle, rgba(83,109,254,0.16) 0%, transparent 72%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-10 h-96 w-96 rounded-full blur-[120px]"
        style={{ background: "radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 72%)" }}
      />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary">
            Sticky AI Workflow
          </span>
          <h2
            id="sticky-showcase-heading"
            className="mt-3 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
          >
            Watch raw research evolve into a{" "}
            <span className="font-editorial italic font-normal text-secondary">
              complete
            </span>{" "}
            deck as you scroll.
          </h2>
          <p className="mt-3 text-base leading-relaxed text-muted">
            Every layer of a Slyvora presentation is built sequentially and traceably—from primary source retrieval to export-grade layout geometry.
          </p>
        </div>

        {/* Mobile / Tablet Quick Selector */}
        <div className="mt-8 flex gap-2 overflow-x-auto pb-2 lg:hidden no-scrollbar">
          {STAGES.map((st, idx) => (
            <button
              key={st.id}
              type="button"
              suppressHydrationWarning
              onClick={() => setActiveIdx(idx)}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                activeIdx === idx
                  ? "border-primary bg-primary/15 text-foreground"
                  : "glass-surface-subtle text-muted hover:text-foreground"
              )}
            >
              <span className="mr-1.5 font-mono text-secondary">{st.step}</span>
              {st.title}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12 lg:items-start">
          {/* Left Scrolling Narrative Steps */}
          <div className="min-w-0 space-y-4 lg:col-span-5 lg:space-y-24 lg:py-8">
            {STAGES.map((st, idx) => {
              const Icon = st.icon;
              const isActive = idx === activeIdx;
              return (
                <div
                  key={st.id}
                  data-step-index={idx}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "cursor-pointer rounded-[18px] p-5 transition-all duration-300 lg:p-6",
                    isActive
                      ? "glass-surface-elevated glass-selected"
                      : "glass-surface-subtle opacity-75 hover:border-primary/40 hover:opacity-100"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold tracking-wider text-primary">
                      STAGE {st.step}
                    </span>
                    <span className="rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[10px] text-secondary">
                      {st.tag}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-2.5">
                    <div
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isActive
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-surface-muted text-muted"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h3 className="font-display text-lg font-semibold text-foreground">
                        {st.title}
                      </h3>
                      <p className="text-xs text-secondary">{st.subtitle}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-muted">
                    {st.description}
                  </p>
                </div>
              );
            })}
          </div>

          {/* Right Sticky Presentation Preview */}
          <div className="min-w-0 lg:sticky lg:top-24 lg:col-span-7">
            <div className="glass-surface-elevated overflow-hidden rounded-[22px]">
              <div className="flex items-center justify-between border-b border-border bg-surface-muted/55 px-4 py-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {activeStage.step} / 05
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {activeStage.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {STAGES.map((st, idx) => (
                    <button
                      key={st.id}
                      type="button"
                      suppressHydrationWarning
                      aria-label={`Jump to stage ${st.title}`}
                      onClick={() => setActiveIdx(idx)}
                      className={cn(
                        "h-1.5 rounded-full transition-all cursor-pointer",
                        idx === activeIdx ? "w-6 bg-primary" : "w-1.5 bg-muted/35"
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="p-4 sm:p-6">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStage.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                  >
                    {activeStage.id === "research" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded-lg border border-border bg-surface/80 px-3.5 py-2.5">
                          <span className="font-mono text-xs text-muted">
                            Query: <span className="text-foreground">Grid-Scale Battery Storage Economics</span>
                          </span>
                          <span className="font-mono text-xs text-secondary">Authority Ranked</span>
                        </div>
                        {DECK.sources.map((src) => (
                          <div
                            key={src.sourceKey}
                            className="rounded-lg border border-border bg-surface/80 p-4"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-semibold text-primary">
                                [{src.sourceKey}] {src.publisher}
                              </span>
                              <span className="font-mono text-[11px] text-secondary">
                                {src.authorityTier.replace("_", " ")} · {Math.round(src.credibilityScore * 100)}%
                              </span>
                            </div>
                            <a
                              href={src.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-foreground hover:text-primary"
                            >
                              <span>{src.sourceTitle}</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                            <p className="mt-1 text-xs leading-relaxed text-muted">
                              {src.relevantInformation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeStage.id === "architecture" && (
                      <div className="space-y-2.5">
                        <div className="mb-3 flex items-center justify-between text-xs text-muted">
                          <span className="font-mono uppercase tracking-wider">
                            Deck Blueprint · {DECK.slides.length} Slides
                          </span>
                          <span className="font-mono text-secondary">{DECK.templateId}</span>
                        </div>
                        {DECK.slides.map((sl) => (
                          <div
                            key={sl.slideNumber}
                            className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface/80 px-4 py-3"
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
                                  {sl.subtitle || sl.mainContent || "Title cover slide"}
                                </p>
                              </div>
                            </div>
                            <span className="shrink-0 rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-secondary">
                              {sl.layoutType}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    {activeStage.id === "diagrams" && mindMapSlide.diagramSpec && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm font-medium text-foreground">
                            {mindMapSlide.diagramSpec.title}
                          </span>
                          <span className="rounded bg-primary/15 px-2 py-0.5 font-mono text-[11px] text-primary">
                            {mindMapSlide.diagramSpec.engine.toUpperCase()} · {mindMapSlide.diagramSpec.diagramType}
                          </span>
                        </div>
                        <div className="h-[310px] overflow-hidden rounded-lg border border-border bg-[#111318] p-2">
                          <DiagramRenderer spec={mindMapSlide.diagramSpec} />
                        </div>
                      </div>
                    )}

                    {activeStage.id === "data" && (
                      <div className="overflow-hidden rounded-lg border border-border">
                        <SlideCanvas
                          slide={chartSlide}
                          totalSlides={DECK_ALT.slides.length}
                          templateId={DECK_ALT.templateId}
                          sources={DECK_ALT.sources}
                        />
                      </div>
                    )}

                    {activeStage.id === "completed" && (
                      <div className="space-y-3">
                        <div className="overflow-hidden rounded-lg border border-border">
                          <SlideCanvas
                            slide={timelineSlide}
                            totalSlides={DECK.slides.length}
                            templateId={DECK.templateId}
                            sources={DECK.sources}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs text-muted">
                          <span>Deck: {coverSlide.title}</span>
                          <span className="font-mono text-secondary">
                            Ready for .pptx &amp; .pdf export
                          </span>
                        </div>
                      </div>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
