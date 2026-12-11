"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getTemplateById } from "@/lib/slides/templates";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Button } from "@/components/ui/button";

const FEATURED_GALLERY: {
  templateId: string;
  label: string;
  tagline: string;
  sampleTitle: string;
  sampleSubtitle: string;
}[] = [
  {
    templateId: "academic-research",
    label: "Academic Research",
    tagline: "Scholarly ivory surface & structured citations",
    sampleTitle: "Clinical Trial Evidence Synthesis",
    sampleSubtitle: "Literature review, methodology & statistical rigor",
  },
  {
    templateId: "modern-corporate",
    label: "Modern Corporate",
    tagline: "Executive precision for quarterly & board decks",
    sampleTitle: "FY26 Enterprise Operating Review",
    sampleSubtitle: "Unit economics, retention & regional expansion",
  },
  {
    templateId: "midnight-technology",
    label: "Technology & AI",
    tagline: "Obsidian dark canvas with crisp telemetry grids",
    sampleTitle: "Autonomous Grid Telemetry Architecture",
    sampleSubtitle: "Distributed inference, edge latency & reliability",
  },
  {
    templateId: "minimalist-white",
    label: "Minimalist",
    tagline: "Pure editorial restraint & architectural whitespace",
    sampleTitle: "Design Systems at Global Scale",
    sampleSubtitle: "Component governance & cross-platform tokens",
  },
  {
    templateId: "premium-dark",
    label: "Dark Editorial",
    tagline: "High-contrast slate keynote visual language",
    sampleTitle: "Next-Generation Energy Infrastructure",
    sampleSubtitle: "Strategic capital allocation & grid resilience",
  },
  {
    templateId: "consulting-style",
    label: "Startup Pitch",
    tagline: "Investor-grade hierarchy & decision framing",
    sampleTitle: "Series A Investor Briefing",
    sampleSubtitle: "Market gap, traction curve & 18-month roadmap",
  },
  {
    templateId: "scientific-presentation",
    label: "Scientific Presentation",
    tagline: "Crisp laboratory palette for empirical data",
    sampleTitle: "CRISPR Delivery Vector Benchmarks",
    sampleSubtitle: "Assay sensitivity, safety profile & peer cohorts",
  },
  {
    templateId: "swiss-editorial",
    label: "Swiss Editorial",
    tagline: "Warm paper tone & modernist grid structure",
    sampleTitle: "Global Urban Mobility Report",
    sampleSubtitle: "Electrification economics & policy impact",
  },
];

export function HorizontalTemplateGallery({
  isAuthenticated = false,
}: {
  isAuthenticated?: boolean;
}) {
  const scrollerRef = React.useRef<HTMLDivElement>(null);
  const dragState = React.useRef({ isDown: false, startX: 0, scrollLeft: 0, moved: false });
  const [isDragging, setIsDragging] = React.useState(false);

  const scrollByCard = (dir: -1 | 1) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 380, behavior: "smooth" });
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow normal clicks on links/buttons inside cards
    if ((e.target as HTMLElement).closest("a, button")) return;
    const el = scrollerRef.current;
    if (!el) return;
    dragState.current = {
      isDown: true,
      startX: e.pageX - el.offsetLeft,
      scrollLeft: el.scrollLeft,
      moved: false,
    };
    setIsDragging(true);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState.current.isDown) return;
    const el = scrollerRef.current;
    if (!el) return;
    const x = e.pageX - el.offsetLeft;
    const walk = (x - dragState.current.startX) * 1.25;
    if (Math.abs(walk) > 4) dragState.current.moved = true;
    el.scrollLeft = dragState.current.scrollLeft - walk;
  };

  const onPointerUp = () => {
    dragState.current.isDown = false;
    setIsDragging(false);
  };

  return (
    <section id="templates" className="border-t border-border py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-secondary">
              Design Systems
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Curated templates built for every domain
            </h2>
            <p className="mt-2.5 text-base text-muted">
              Drag horizontally or swipe to inspect our visual systems. Every palette and font pair exports faithfully to PowerPoint and PDF.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => scrollByCard(-1)}
              aria-label="Scroll templates left"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => scrollByCard(1)}
              aria-label="Scroll templates right"
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
            <Button variant="outline" asChild className="ml-1">
              <Link href="/templates">
                All 10 Templates <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Horizontal Draggable / Touch Gallery */}
      <div
        ref={scrollerRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerUp}
        className={`mt-10 flex snap-x snap-mandatory gap-5 overflow-x-auto px-4 pb-4 sm:px-6 lg:px-[max(2rem,calc((100vw-80rem)/2+2rem))] no-scrollbar select-none ${
          isDragging ? "cursor-grabbing" : "cursor-grab"
        }`}
      >
        {FEATURED_GALLERY.map((item) => {
          const tpl = getTemplateById(item.templateId);
          return (
            <div
              key={item.templateId}
              className="glass-surface group flex w-[310px] shrink-0 snap-start flex-col overflow-hidden rounded-[20px] transition-all hover:-translate-y-0.5 hover:border-primary/45 sm:w-[360px]"
            >
              <div className="border-b border-border pointer-events-none">
                <SlideCanvas
                  templateId={tpl.id}
                  totalSlides={10}
                  slide={{
                    slideNumber: 1,
                    title: item.sampleTitle,
                    subtitle: item.sampleSubtitle,
                    mainContent: "",
                    bulletPoints: [],
                    statistics: [],
                    layoutType: "title",
                    sourceKeys: [],
                    speakerNotes: "",
                  }}
                />
              </div>
              <div className="flex flex-1 flex-col justify-between p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {item.label}
                    </h3>
                    <div className="flex items-center gap-1" aria-label="Template color swatches">
                      <span
                        className="h-3 w-3 rounded-full border border-border"
                        style={{ backgroundColor: tpl.colors.background }}
                      />
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: tpl.colors.primary }}
                      />
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: tpl.colors.secondary }}
                      />
                    </div>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{item.tagline}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <span className="font-mono text-[11px] text-muted">
                    {tpl.typography.fontLabel}
                  </span>
                  <Link
                    href={
                      isAuthenticated
                        ? `/create?template=${tpl.id}`
                        : `/auth/signup?next=${encodeURIComponent(`/create?template=${tpl.id}`)}`
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                  >
                    Use style <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
