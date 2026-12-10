"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight, FileText, X } from "lucide-react";
import type {
  PresentationCustomization,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Button } from "@/components/ui/button";

export function PresenterOverlay({
  slides,
  initialIndex,
  templateId,
  customization,
  sources,
  onClose,
}: {
  slides: SlideContent[];
  initialIndex: number;
  templateId: string;
  customization?: Partial<PresentationCustomization>;
  sources: ResearchSource[];
  onClose: () => void;
}) {
  const [index, setIndex] = React.useState(initialIndex);
  const [showNotes, setShowNotes] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        setIndex((i) => Math.min(slides.length - 1, i + 1));
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [slides.length, onClose]);

  const current = slides[index] || slides[0];

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-neutral-950 text-white">
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-3">
        <span className="font-mono text-xs text-neutral-400">
          Slide {index + 1} of {slides.length} · Use ← → keys to navigate
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowNotes((s) => !s)}
            className="text-neutral-300 hover:bg-white/10 hover:text-white"
          >
            <FileText className="h-4 w-4" />
            <span>{showNotes ? "Hide Notes" : "Speaker Notes"}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            className="text-neutral-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6 overflow-hidden">
        <div className="w-full max-w-6xl overflow-hidden rounded-xl shadow-2xl">
          <SlideCanvas
            slide={current}
            totalSlides={slides.length}
            templateId={templateId}
            customization={customization}
            sources={sources}
          />
        </div>
      </div>

      {showNotes && (
        <div className="border-t border-white/10 bg-neutral-900 px-6 py-4 text-sm text-neutral-200">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-neutral-400">
            Speaker Notes
          </p>
          <p>{current.speakerNotes || "No speaker notes for this slide."}</p>
        </div>
      )}

      <div className="flex items-center justify-center gap-4 border-t border-white/10 py-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={index === 0}
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          className="text-white hover:bg-white/10"
        >
          <ChevronLeft className="h-4 w-4" /> Previous
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={index >= slides.length - 1}
          onClick={() => setIndex((i) => Math.min(slides.length - 1, i + 1))}
          className="text-white hover:bg-white/10"
        >
          Next <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
