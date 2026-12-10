"use client";

import { motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Circle,
  Cpu,
  FileCheck2,
  Globe2,
  Layers,
  Loader2,
  Network,
} from "lucide-react";
import type { ResearchProgressEvent, ResearchProgressStage } from "@/types/presentation";
import { cn } from "@/lib/utils";

const ORDERED_STAGES: { stage: ResearchProgressStage; stepNumber: string; defaultLabel: string }[] = [
  { stage: "understanding_topic", stepNumber: "01", defaultLabel: "Understanding the topic" },
  { stage: "searching_sources", stepNumber: "02", defaultLabel: "Researching reliable sources" },
  { stage: "organising_content", stepNumber: "03", defaultLabel: "Organizing the presentation" },
  { stage: "writing_slides", stepNumber: "04", defaultLabel: "Writing slide content" },
  { stage: "planning_visuals", stepNumber: "05", defaultLabel: "Planning diagrams and visuals" },
  { stage: "generating_diagrams", stepNumber: "06", defaultLabel: "Generating diagrams" },
  { stage: "designing_slides", stepNumber: "07", defaultLabel: "Designing slides" },
  { stage: "quality_assurance", stepNumber: "08", defaultLabel: "Checking presentation quality" },
  { stage: "preparing_downloads", stepNumber: "09", defaultLabel: "Preparing PowerPoint and PDF" },
];

export function ResearchProgressPanel({
  events,
  error,
  fullScreen = false,
  topic,
}: {
  events: Record<string, ResearchProgressEvent>;
  error?: string | null;
  fullScreen?: boolean;
  topic?: string;
}) {
  const allEvents = Object.values(events);
  const sourcesFound =
    allEvents.reduce((max, e) => Math.max(max, e.sourcesFound || 0), 0);
  const slidesCompleted =
    allEvents.reduce((max, e) => Math.max(max, e.slidesCompleted || 0), 0);
  const totalSlides =
    allEvents.reduce((max, e) => Math.max(max, e.totalSlides || 0), 0);
  const diagramsGenerated =
    allEvents.reduce((max, e) => Math.max(max, e.diagramsGenerated || 0), 0);
  const qualityScore = allEvents.find((e) => typeof e.qualityScore === "number")?.qualityScore;
  const latestProvider = [...allEvents].reverse().find((e) => e.providerUsed || e.modelUsed);
  const fallbackNotice = [...allEvents].reverse().find((e) => e.fallbackNotice)?.fallbackNotice;

  const activeStage = ORDERED_STAGES.find((s) => events[s.stage]?.status === "active");
  const completedCount = ORDERED_STAGES.filter((s) => events[s.stage]?.status === "completed").length;

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface shadow-soft",
        fullScreen ? "mx-auto w-full max-w-4xl p-6 sm:p-8" : "p-6"
      )}
    >
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <Cpu className="h-3 w-3" />
            Live Multi-Stage Pipeline
          </span>
          <h3 className="mt-2 text-lg font-bold tracking-tight text-foreground sm:text-xl">
            {topic ? `Building: ${topic}` : "Live Research & Generation Workspace"}
          </h3>
          <p className="mt-1 text-xs text-muted">
            {activeStage
              ? `Active: ${events[activeStage.stage]?.label || activeStage.defaultLabel}`
              : `${completedCount} of ${ORDERED_STAGES.length} stages completed — status reflects actual backend verification.`}
          </p>
        </div>

        {latestProvider && (
          <div className="rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-right text-[11px]">
            <p className="font-medium text-foreground">
              {latestProvider.providerUsed} / {latestProvider.modelUsed}
            </p>
            <p className="text-muted">Active AI Router</p>
          </div>
        )}
      </div>

      {/* Live Backend Counters (no fake percentages) */}
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-surface-muted/50 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <Globe2 className="h-3.5 w-3.5 text-secondary" />
            <span>Research Sources</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-foreground">{sourcesFound}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/50 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <Layers className="h-3.5 w-3.5 text-primary" />
            <span>Slides Completed</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-foreground">
            {slidesCompleted}
            {totalSlides > 0 ? <span className="text-sm font-normal text-muted"> / {totalSlides}</span> : ""}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/50 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <Network className="h-3.5 w-3.5 text-secondary" />
            <span>Diagrams Rendered</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-foreground">{diagramsGenerated}</p>
        </div>

        <div className="rounded-xl border border-border bg-surface-muted/50 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted">
            <FileCheck2 className="h-3.5 w-3.5 text-primary" />
            <span>Quality Score</span>
          </div>
          <p className="mt-1.5 font-mono text-xl font-bold text-foreground">
            {typeof qualityScore === "number" ? `${qualityScore}/100` : "Pending"}
          </p>
        </div>
      </div>

      {fallbackNotice && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs text-amber-800 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          <span>{fallbackNotice}</span>
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-1">
        {ORDERED_STAGES.map((item) => {
          const ev = events[item.stage];
          const status = ev?.status;
          return (
            <motion.div
              key={item.stage}
              initial={{ opacity: 0.85 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={cn(
                "flex items-start gap-3 rounded-xl border px-4 py-3 transition-colors",
                status === "active"
                  ? "border-primary/50 bg-primary/5"
                  : status === "completed"
                  ? "border-secondary/35 bg-secondary/5"
                  : status === "error"
                  ? "border-destructive/40 bg-destructive/5"
                  : "border-border bg-surface-muted/35 opacity-60"
              )}
            >
              <span className="mt-0.5 font-mono text-xs font-semibold text-muted">
                {item.stepNumber}
              </span>

              <div className="mt-0.5 shrink-0">
                {status === "active" ? (
                  <Loader2 className="h-4 w-4 animate-spin text-primary" />
                ) : status === "completed" ? (
                  <CheckCircle2 className="h-4 w-4 text-secondary" />
                ) : status === "error" ? (
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                ) : (
                  <Circle className="h-4 w-4 text-muted/45" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">
                    {ev?.label || item.defaultLabel}
                  </p>
                  {ev?.status === "completed" && (
                    <span className="text-[11px] font-medium text-secondary">Done</span>
                  )}
                </div>
                {ev?.detail && <p className="mt-0.5 text-xs text-muted">{ev.detail}</p>}
              </div>
            </motion.div>
          );
        })}
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Pipeline interrupted</p>
            <p className="mt-0.5">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
