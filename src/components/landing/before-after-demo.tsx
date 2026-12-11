"use client";

import * as React from "react";
import { ArrowLeftRight, CheckCircle2, XCircle } from "lucide-react";
import { SAMPLE_PRESENTATIONS } from "@/components/slides/sample-decks";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { GlassSurface } from "@/components/ui/glass";
import { cn } from "@/lib/utils";

const AFTER_DECK = SAMPLE_PRESENTATIONS[0];
const AFTER_SLIDE = AFTER_DECK.slides[1];

export function BeforeAfterDemo() {
  const [view, setView] = React.useState<"compare" | "before" | "after">("compare");
  const [splitPct, setSplitPct] = React.useState(52);

  return (
    <section className="border-t border-border py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.18em] text-primary">
              Before &amp; After
            </span>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              From cluttered bullet walls to{" "}
              <span className="font-editorial italic font-normal text-primary">
                visual clarity
              </span>
            </h2>
            <p className="mt-2.5 text-base text-muted">
              Drag the divider or toggle views to see how Slyvora restructures generic text dumps into source-backed architecture diagrams and scannable hierarchy.
            </p>
          </div>

          <div
            role="group"
            aria-label="Comparison view mode"
            className="glass-surface-subtle inline-flex rounded-xl p-1"
          >
            {[
              { id: "compare", label: "Split Slider" },
              { id: "before", label: "Ordinary AI" },
              { id: "after", label: "Slyvora" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                suppressHydrationWarning
                onClick={() => setView(tab.id as typeof view)}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  view === tab.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted hover:text-foreground"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Split Comparison */}
        <GlassSurface variant="default" className="mt-10 overflow-hidden rounded-[22px] p-2 sm:p-3">
          <div className="overflow-hidden rounded-[16px] border border-border">
          {view === "compare" ? (
            <div>
              <div className="relative aspect-[16/9] w-full overflow-hidden select-none">
                {/* Base Layer: AFTER (Slyvora Visual Slide) */}
                <div className="absolute inset-0">
                  <SlideCanvas
                    slide={AFTER_SLIDE}
                    totalSlides={AFTER_DECK.slides.length}
                    templateId={AFTER_DECK.templateId}
                    sources={AFTER_DECK.sources}
                  />
                </div>

                {/* Clipped Layer: BEFORE (Generic Text Slide) */}
                <div
                  className="absolute inset-0 overflow-hidden"
                  style={{ clipPath: `inset(0 ${100 - splitPct}% 0 0)` }}
                >
                  <div className="flex h-full w-full flex-col justify-between bg-[#ECECEC] p-6 text-[#222] sm:p-12">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded bg-red-600/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-red-700">
                        <XCircle className="h-3 w-3" /> Generic AI Text Slide
                      </span>
                      <h3 className="mt-3 text-xl font-bold text-[#1A1A1A] sm:text-3xl">
                        AI Pipeline in Clinical Diagnostics
                      </h3>
                      <ul className="mt-4 space-y-2 text-xs leading-relaxed text-[#444] sm:mt-6 sm:space-y-3 sm:text-sm">
                        <li>• First, hospital systems collect imaging data such as DICOM scans and electronic health records from various radiology departments.</li>
                        <li>• Then the software performs normalization, de-identification, and preprocessing before running convolutional or transformer models.</li>
                        <li>• After feature extraction, risk scoring algorithms classify urgent cases and notify clinicians in a prioritized worklist queue.</li>
                        <li>• Studies suggest AI improves efficiency significantly across many healthcare centers worldwide (source: general knowledge).</li>
                        <li>• Implementation requires careful workflow integration, continuous monitoring, and compliance with healthcare regulations.</li>
                      </ul>
                    </div>
                    <div className="flex items-center justify-between border-t border-black/10 pt-3 text-[11px] text-[#666]">
                      <span>Unverified claims · No visual structure</span>
                      <span>Slide 2</span>
                    </div>
                  </div>
                </div>

                {/* Vertical Divider Handle */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-primary shadow-md"
                  style={{ left: `${splitPct}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-primary text-white shadow-lg">
                    <ArrowLeftRight className="h-4 w-4" />
                  </div>
                </div>

                {/* Accessible Range Input Overlay */}
                <input
                  type="range"
                  suppressHydrationWarning
                  min={8}
                  max={92}
                  value={splitPct}
                  onChange={(e) => setSplitPct(Number(e.target.value))}
                  aria-label="Slide comparison split percentage"
                  className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-muted/50 px-4 py-3 text-xs text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <XCircle className="h-3.5 w-3.5 text-destructive" />
                  Left: Generic wall of bullets with vague sourcing
                </span>
                <span className="font-mono text-[11px] text-foreground">
                  Drag anywhere across the slide ({splitPct}%)
                </span>
                <span className="inline-flex items-center gap-1.5 text-secondary font-medium">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Right: Slyvora D2 architecture + cited FDA/journal sources
                </span>
              </div>
            </div>
          ) : view === "before" ? (
            <div className="aspect-[16/9] flex flex-col justify-between bg-[#ECECEC] p-8 text-[#222] sm:p-12">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded bg-red-600/10 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase text-red-700">
                  <XCircle className="h-3.5 w-3.5" /> Before: Ordinary AI Slide
                </span>
                <h3 className="mt-4 text-2xl font-bold text-[#1A1A1A] sm:text-3xl">
                  AI Pipeline in Clinical Diagnostics
                </h3>
                <ul className="mt-6 space-y-3 text-sm leading-relaxed text-[#444]">
                  <li>• First, hospital systems collect imaging data such as DICOM scans and electronic health records from various radiology departments.</li>
                  <li>• Then the software performs normalization, de-identification, and preprocessing before running convolutional or transformer models.</li>
                  <li>• After feature extraction, risk scoring algorithms classify urgent cases and notify clinicians in a prioritized worklist queue.</li>
                  <li>• Studies suggest AI improves efficiency significantly across many healthcare centers worldwide (source: general knowledge).</li>
                </ul>
              </div>
              <div className="border-t border-black/10 pt-3 text-xs text-[#666]">
                Dense prose, zero visual hierarchy, unverified claims
              </div>
            </div>
          ) : (
            <SlideCanvas
              slide={AFTER_SLIDE}
              totalSlides={AFTER_DECK.slides.length}
              templateId={AFTER_DECK.templateId}
              sources={AFTER_DECK.sources}
            />
          )}
          </div>
        </GlassSurface>
      </div>
    </section>
  );
}
