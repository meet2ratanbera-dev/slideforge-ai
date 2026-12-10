"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  Clock,
  Cpu,
  FileCheck2,
  Network,
  Sparkles,
} from "lucide-react";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { SAMPLE_PRESENTATIONS } from "@/components/slides/sample-decks";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const HERO_SLIDES = [
  {
    id: "arch",
    label: "Architecture Diagram",
    icon: Cpu,
    deck: SAMPLE_PRESENTATIONS[0],
    slide: SAMPLE_PRESENTATIONS[0].slides[1],
  },
  {
    id: "chart",
    label: "Research Data Chart",
    icon: BarChart3,
    deck: SAMPLE_PRESENTATIONS[0],
    slide: SAMPLE_PRESENTATIONS[0].slides[2],
  },
  {
    id: "infographic",
    label: "Cycle Infographic",
    icon: Network,
    deck: SAMPLE_PRESENTATIONS[0],
    slide: SAMPLE_PRESENTATIONS[0].slides[3],
  },
  {
    id: "mindmap",
    label: "Concept Mind Map",
    icon: Sparkles,
    deck: SAMPLE_PRESENTATIONS[1],
    slide: SAMPLE_PRESENTATIONS[1].slides[1],
  },
  {
    id: "timeline",
    label: "Milestone Timeline",
    icon: Clock,
    deck: SAMPLE_PRESENTATIONS[1],
    slide: SAMPLE_PRESENTATIONS[1].slides[2],
  },
];

export function HeroInteractivePreview() {
  const [activeIdx, setActiveIdx] = React.useState(0);
  const current = HERO_SLIDES[activeIdx];

  return (
    <div className="mx-auto mt-14 max-w-5xl text-left">
      <div className="rounded-2xl border border-border bg-surface p-3 shadow-soft sm:p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {HERO_SLIDES.map((item, idx) => {
              const Icon = item.icon;
              const active = idx === activeIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all cursor-pointer",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted hover:bg-surface-muted hover:text-foreground"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <Badge variant="teal" className="gap-1">
              <FileCheck2 className="h-3 w-3" />
              <span>Source-Verified Output</span>
            </Badge>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-border">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              <SlideCanvas
                slide={current.slide}
                totalSlides={current.deck.slides.length}
                templateId={current.deck.templateId}
                sources={current.deck.sources}
              />
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-muted">
          <span>
            Template: <strong className="text-foreground">{current.deck.templateId}</strong> · Layout:{" "}
            <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-primary">
              {current.slide.layoutType}
            </code>
            {current.slide.diagramSpec && (
              <>
                {" "}
                · Diagram Engine:{" "}
                <code className="rounded bg-surface-muted px-1.5 py-0.5 font-mono text-[11px] text-secondary">
                  {current.slide.diagramSpec.engine}
                </code>
              </>
            )}
          </span>
          <span>Exports to editable PowerPoint (.pptx) &amp; vector PDF</span>
        </div>
      </div>
    </div>
  );
}
