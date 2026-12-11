"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  FileArchive,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Loader2,
  Play,
  Plus,
  Redo2,
  ScrollText,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { toast } from "sonner";
import type {
  PresentationCustomization,
  QualityReport,
  ResearchSource,
  SlideContent,
} from "@/types/presentation";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { SortableThumbnail } from "@/components/editor/sortable-thumbnail";
import { RightInspector } from "@/components/editor/right-inspector";
import { PresenterOverlay } from "@/components/editor/presenter-overlay";
import { SlyvoraMark } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { AmbientBackdrop } from "@/components/ui/glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { exportSlidesPngZip } from "@/lib/export/png";
import { buildOutlineMarkdown } from "@/lib/export/pdf";
import { sanitizeFilename } from "@/lib/utils";

interface DeckState {
  title: string;
  templateId: string;
  customization: Partial<PresentationCustomization>;
  slides: SlideContent[];
}

export default function PresentationEditorPage() {
  const params = useParams<{ id: string }>();
  const presentationId = params.id;

  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  const [topic, setTopic] = React.useState("");
  const [language, setLanguage] = React.useState("English");
  const [sources, setSources] = React.useState<ResearchSource[]>([]);

  const [deck, setDeck] = React.useState<DeckState>({
    title: "Untitled Presentation",
    templateId: "minimalist",
    customization: {},
    slides: [],
  });
  const [history, setHistory] = React.useState<DeckState[]>([]);
  const [future, setFuture] = React.useState<DeckState[]>([]);
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const [zoom, setZoom] = React.useState<number>(100);
  const [presenting, setPresenting] = React.useState(false);

  const [saveState, setSaveState] = React.useState<"saved" | "saving" | "dirty" | "error">("saved");
  const [exporting, setExporting] = React.useState<string | null>(null);
  const [qualityReport, setQualityReport] = React.useState<QualityReport | null>(null);
  const [qaModalOpen, setQaModalOpen] = React.useState(false);
  const saveTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasLoadedRef = React.useRef(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  React.useEffect(() => {
    const loadPresentation = async () => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await fetch(`/api/presentations/${presentationId}`);
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error?.message || "Presentation not found.");
        }

        const p = data.presentation;
        const loadedSlides: SlideContent[] = (data.slides || []).map(
          (row: { id: string; slide_number: number; slide_content_json: SlideContent }) => ({
            ...row.slide_content_json,
            id: row.id || `slide-${row.slide_number}`,
            slideNumber: row.slide_number,
          })
        );

        const loadedSources: ResearchSource[] = (data.sources || []).map(
          (src: {
            id: string;
            source_key: string;
            source_url: string;
            source_title: string;
            publisher: string;
            authority_tier: ResearchSource["authorityTier"];
            credibility_score: number;
            publication_date: string | null;
            access_date: string;
            relevant_information: string;
            verified_claims: ResearchSource["verifiedClaims"];
          }) => ({
            id: src.id,
            sourceKey: src.source_key,
            sourceUrl: src.source_url,
            sourceTitle: src.source_title,
            publisher: src.publisher,
            authorityTier: src.authority_tier,
            credibilityScore: Number(src.credibility_score),
            publicationDate: src.publication_date,
            accessDate: src.access_date,
            relevantInformation: src.relevant_information,
            verifiedClaims: src.verified_claims || [],
          })
        );

        setTopic(p.topic || "");
        setLanguage(p.language || "English");
        setSources(loadedSources);
        setQualityReport(p.quality_report_json || null);
        setDeck({
          title: p.title,
          templateId: p.template_id,
          customization: p.customization || {},
          slides: loadedSlides,
        });
        hasLoadedRef.current = true;
      } catch (err) {
        setLoadError(err instanceof Error ? err.message : "Failed to load presentation");
      } finally {
        setLoading(false);
      }
    };
    loadPresentation();
  }, [presentationId]);

  const scheduleAutosave = React.useCallback(
    (nextDeck: DeckState) => {
      if (!hasLoadedRef.current) return;
      setSaveState("dirty");
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);

      saveTimerRef.current = setTimeout(async () => {
        setSaveState("saving");
        try {
          const res = await fetch(`/api/presentations/${presentationId}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              title: nextDeck.title,
              templateId: nextDeck.templateId,
              customization: nextDeck.customization,
              slides: nextDeck.slides,
            }),
          });
          if (!res.ok) throw new Error("Autosave failed");
          setSaveState("saved");
        } catch {
          setSaveState("error");
        }
      }, 900);
    },
    [presentationId]
  );

  const commitDeckChange = React.useCallback(
    (updater: (prev: DeckState) => DeckState) => {
      setDeck((prev) => {
        const next = updater(prev);
        setHistory((h) => [...h.slice(-24), prev]);
        setFuture([]);
        scheduleAutosave(next);
        return next;
      });
    },
    [scheduleAutosave]
  );

  const handleUndo = React.useCallback(() => {
    setHistory((h) => {
      if (h.length === 0) return h;
      const previous = h[h.length - 1];
      setFuture((f) => [deck, ...f]);
      setDeck(previous);
      scheduleAutosave(previous);
      return h.slice(0, -1);
    });
  }, [deck, scheduleAutosave]);

  const handleRedo = React.useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setHistory((h) => [...h, deck]);
      setDeck(next);
      scheduleAutosave(next);
      return f.slice(1);
    });
  }, [deck, scheduleAutosave]);

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        if (e.shiftKey) {
          e.preventDefault();
          handleRedo();
        } else {
          e.preventDefault();
          handleUndo();
        }
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const activeSlide = deck.slides[selectedIndex] || deck.slides[0];

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = deck.slides.findIndex((s, i) => (s.id || `slide-${i}`) === active.id);
    const newIndex = deck.slides.findIndex((s, i) => (s.id || `slide-${i}`) === over.id);
    if (oldIndex === -1 || newIndex === -1) return;

    commitDeckChange((prev) => {
      const moved = arrayMove(prev.slides, oldIndex, newIndex).map((s, idx) => ({
        ...s,
        slideNumber: idx + 1,
      }));
      return { ...prev, slides: moved };
    });
    setSelectedIndex(newIndex);
  };

  const handleAddSlide = () => {
    commitDeckChange((prev) => {
      const newNum = prev.slides.length + 1;
      const newSlide: SlideContent = {
        id: `slide-${Date.now()}`,
        slideNumber: newNum,
        title: `New Slide ${newNum}`,
        subtitle: "Add a concise subtitle",
        mainContent: "Enter key synthesis or supporting context here.",
        bulletPoints: ["First key insight", "Second supporting observation"],
        statistics: [],
        layoutType: "text_image",
        sourceKeys: [],
        speakerNotes: "",
      };
      return { ...prev, slides: [...prev.slides, newSlide] };
    });
    setSelectedIndex(deck.slides.length);
  };

  const handleDuplicateSlide = (index: number) => {
    commitDeckChange((prev) => {
      const target = prev.slides[index];
      const copy: SlideContent = {
        ...JSON.parse(JSON.stringify(target)),
        id: `slide-${Date.now()}`,
        title: `${target.title} (Copy)`,
      };
      const next = [...prev.slides];
      next.splice(index + 1, 0, copy);
      return {
        ...prev,
        slides: next.map((s, idx) => ({ ...s, slideNumber: idx + 1 })),
      };
    });
    setSelectedIndex(index + 1);
  };

  const handleDeleteSlide = (index: number) => {
    if (deck.slides.length <= 1) return;
    commitDeckChange((prev) => {
      const next = prev.slides
        .filter((_, i) => i !== index)
        .map((s, idx) => ({ ...s, slideNumber: idx + 1 }));
      return { ...prev, slides: next };
    });
    setSelectedIndex((prevIdx) => Math.max(0, Math.min(prevIdx, deck.slides.length - 2)));
  };

  const handleExport = async (format: "pptx" | "pdf" | "png" | "outline") => {
    setExporting(format);
    try {
      const baseName = sanitizeFilename(deck.title);

      if (format === "png") {
        const zipBlob = await exportSlidesPngZip({
          title: deck.title,
          slides: deck.slides,
          templateId: deck.templateId,
          customization: deck.customization,
        });
        const url = URL.createObjectURL(zipBlob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${baseName}-slides-png.zip`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Downloaded PNG slide bundle (.zip).");
        return;
      }

      if (format === "outline") {
        const md = buildOutlineMarkdown({
          title: deck.title,
          topic,
          slides: deck.slides,
          sources,
          citationStyle: deck.customization.citationStyle,
        });
        const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${baseName}-outline.md`;
        a.click();
        URL.revokeObjectURL(url);
        toast.success("Downloaded presentation outline (.md).");
        return;
      }

      const res = await fetch(`/api/export/${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentationId,
          title: deck.title,
          templateId: deck.templateId,
          customization: deck.customization,
          slides: deck.slides,
          sources,
        }),
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error?.message || `Export to ${format.toUpperCase()} failed`);
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${baseName}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${format.toUpperCase()} successfully.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (loadError || !activeSlide) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <p className="text-base font-semibold text-foreground">
          {loadError || "Could not open presentation."}
        </p>
        <Button asChild>
          <Link href="/dashboard/presentations">Return to Library</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-background text-foreground font-ui">
      <AmbientBackdrop intensity="subtle" />
      {/* TOP GLASS EDITOR BAR */}
      <header className="glass-surface-elevated z-20 flex h-14 shrink-0 items-center justify-between gap-3 rounded-none border-x-0 border-t-0 px-3 sm:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/dashboard"
            title="Slyvora Workspace"
            className="hidden shrink-0 sm:inline-flex"
          >
            <SlyvoraMark size={28} />
          </Link>
          <Button variant="ghost" size="icon" asChild className="h-8 w-8 shrink-0">
            <Link href="/dashboard/presentations" title="Back to Library">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <Input
            value={deck.title}
            onChange={(e) => commitDeckChange((prev) => ({ ...prev, title: e.target.value }))}
            className="h-8 max-w-[260px] border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus:border-primary"
          />
          <span className="hidden items-center gap-1 text-xs text-muted sm:inline-flex">
            {saveState === "saving" ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Saving...
              </>
            ) : saveState === "dirty" ? (
              "Unsaved edits"
            ) : saveState === "error" ? (
              <span className="text-destructive">Autosave failed</span>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5 text-secondary" /> Saved
              </>
            )}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            disabled={history.length === 0}
            onClick={handleUndo}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            disabled={future.length === 0}
            onClick={handleRedo}
            title="Redo (Ctrl+Y)"
          >
            <Redo2 className="h-4 w-4" />
          </Button>

          <div className="mx-1 hidden h-5 w-px bg-border sm:block" />

          <div className="hidden items-center gap-1 sm:flex">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setZoom((z) => Math.max(50, z - 15))}
              title="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="w-11 text-center font-mono text-xs text-muted">{zoom}%</span>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => setZoom((z) => Math.min(135, z + 15))}
              title="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
          </div>

          {qualityReport && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setQaModalOpen(true)}
              className="hidden md:inline-flex gap-1.5"
              title="View Presentation Quality Report"
            >
              <FileCheck2 className="h-3.5 w-3.5 text-secondary" />
              <span className="font-mono text-xs">{qualityReport.overallScore}/100</span>
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setPresenting(true)}
            className="hidden sm:inline-flex"
          >
            <Play className="h-3.5 w-3.5" />
            <span>Present</span>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" disabled={Boolean(exporting)}>
                {exporting ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Download className="h-3.5 w-3.5" />
                )}
                <span>Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => handleExport("pptx")}>
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                <span>Editable PowerPoint (.pptx)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("pdf")}>
                <FileText className="h-4 w-4 text-secondary" />
                <span>Vector PDF (.pdf)</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleExport("png")}>
                <FileArchive className="h-4 w-4" />
                <span>PNG Slide Images (.zip)</span>
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => handleExport("outline")}>
                <ScrollText className="h-4 w-4" />
                <span>Presentation Outline (.md)</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <ThemeToggle />
        </div>
      </header>

      {/* 3-PANE WORKSPACE */}
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        {/* LEFT GLASS SIDEBAR: SLIDE THUMBNAILS */}
        <aside className="glass-surface flex w-full shrink-0 flex-col rounded-none border-x-0 border-t-0 lg:w-58 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
            <span className="text-xs font-semibold text-muted">
              Slides ({deck.slides.length})
            </span>
            <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={handleAddSlide}>
              <Plus className="h-3.5 w-3.5" /> Add
            </Button>
          </div>

          <div className="flex gap-2.5 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:overflow-y-auto">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={handleDragEnd}
            >
              <SortableContext
                items={deck.slides.map((s, i) => s.id || `slide-${i}`)}
                strategy={verticalListSortingStrategy}
              >
                {deck.slides.map((s, idx) => {
                  const id = s.id || `slide-${idx}`;
                  return (
                    <div key={id} className="w-44 shrink-0 lg:w-full">
                      <SortableThumbnail
                        id={id}
                        slide={s}
                        totalSlides={deck.slides.length}
                        templateId={deck.templateId}
                        customization={deck.customization}
                        isSelected={idx === selectedIndex}
                        canDelete={deck.slides.length > 1}
                        onSelect={() => setSelectedIndex(idx)}
                        onDuplicate={() => handleDuplicateSlide(idx)}
                        onDelete={() => handleDeleteSlide(idx)}
                      />
                    </div>
                  );
                })}
              </SortableContext>
            </DndContext>
          </div>
        </aside>

        {/* CENTER CANVAS (Unobstructed, Crisp, Solid) */}
        <main className="flex min-w-0 flex-1 flex-col items-center justify-center overflow-auto bg-transparent p-4 sm:p-8">
          <div
            style={{ width: `${Math.min(1040, Math.round(900 * (zoom / 100)))}px` }}
            className="max-w-full overflow-hidden rounded-2xl border border-border bg-white shadow-[0_18px_48px_rgba(23,25,29,0.12)] transition-[width] duration-150"
          >
            <SlideCanvas
              slide={activeSlide}
              totalSlides={deck.slides.length}
              templateId={deck.templateId}
              customization={deck.customization}
              sources={sources}
              editable
              onChangeSlide={(updated) => {
                commitDeckChange((prev) => {
                  const next = [...prev.slides];
                  next[selectedIndex] = updated;
                  return { ...prev, slides: next };
                });
              }}
            />
          </div>

          <p className="mt-3 text-xs text-muted">
            Click directly on slide titles, subtitles, body text, or bullet points to edit inline.
          </p>
        </main>

        {/* RIGHT INSPECTOR */}
        <RightInspector
          presentationId={presentationId}
          slide={activeSlide}
          allSlides={deck.slides}
          templateId={deck.templateId}
          customization={deck.customization}
          sources={sources}
          topic={topic}
          language={language}
          onUpdateSlide={(updated) => {
            commitDeckChange((prev) => {
              const next = [...prev.slides];
              next[selectedIndex] = updated;
              return { ...prev, slides: next };
            });
          }}
          onChangeTemplate={(templateId) =>
            commitDeckChange((prev) => ({ ...prev, templateId }))
          }
          onChangeCustomization={(patch) =>
            commitDeckChange((prev) => ({
              ...prev,
              customization: { ...prev.customization, ...patch },
            }))
          }
        />
      </div>

      {presenting && (
        <PresenterOverlay
          slides={deck.slides}
          initialIndex={selectedIndex}
          templateId={deck.templateId}
          customization={deck.customization}
          sources={sources}
          onClose={() => setPresenting(false)}
        />
      )}

      {qualityReport && (
        <Dialog open={qaModalOpen} onOpenChange={setQaModalOpen}>
          <DialogContent className="max-w-xl">
            <DialogHeader>
              <DialogTitle>Presentation Quality Assurance Report</DialogTitle>
              <DialogDescription>
                Multi-stage evaluation across content accuracy, visual balance, presentation flow, and technical integrity.
              </DialogDescription>
            </DialogHeader>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Content", score: qualityReport.categoryScores.content },
                { label: "Visual", score: qualityReport.categoryScores.visual },
                { label: "Flow", score: qualityReport.categoryScores.presentation },
                { label: "Technical", score: qualityReport.categoryScores.technical },
              ].map((cat) => (
                <div
                  key={cat.label}
                  className="rounded-xl border border-border bg-surface-muted/50 p-3 text-center"
                >
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted">
                    {cat.label}
                  </p>
                  <p className="mt-1 font-mono text-xl font-bold text-foreground">
                    {cat.score}
                  </p>
                </div>
              ))}
            </div>

            {qualityReport.issues.length === 0 ? (
              <p className="rounded-lg border border-secondary/30 bg-secondary/10 p-3 text-xs text-foreground">
                All slides passed quality verification with zero outstanding issues.
              </p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {qualityReport.issues.map((iss, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 rounded-lg border border-border p-2.5 text-xs"
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Badge variant={iss.severity === "critical" ? "default" : "neutral"}>
                          Slide {iss.slideNumber} · {iss.category}
                        </Badge>
                        {iss.autoRepaired && <Badge variant="teal">Auto-Repaired</Badge>}
                      </div>
                      <p className="mt-1 text-muted">{iss.message}</p>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 shrink-0 text-xs"
                      onClick={() => {
                        setSelectedIndex(Math.max(0, iss.slideNumber - 1));
                        setQaModalOpen(false);
                      }}
                    >
                      Inspect
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
