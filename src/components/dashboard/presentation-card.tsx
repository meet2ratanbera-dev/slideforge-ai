"use client";

import * as React from "react";
import Link from "next/link";
import {
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Loader2,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import type { PresentationCustomization, SlideContent } from "@/types/presentation";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDate, formatRelativeTime, sanitizeFilename } from "@/lib/utils";

export interface PresentationSummary {
  id: string;
  title: string;
  topic: string;
  presentation_type: string;
  slide_count: number;
  template_id: string;
  language: string;
  customization?: Partial<PresentationCustomization>;
  status: string;
  created_at: string;
  updated_at: string;
  slides?: {
    id: string;
    slide_number: number;
    slide_content_json: SlideContent;
  }[];
}

export function PresentationCard({
  item,
  viewMode = "grid",
  onRefresh,
}: {
  item: PresentationSummary;
  viewMode?: "grid" | "list";
  onRefresh: () => void;
}) {
  const [renameOpen, setRenameOpen] = React.useState(false);
  const [deleteOpen, setDeleteOpen] = React.useState(false);
  const [newTitle, setNewTitle] = React.useState(item.title);
  const [busy, setBusy] = React.useState(false);
  const [exporting, setExporting] = React.useState<"pptx" | "pdf" | null>(null);

  const firstSlide: SlideContent = item.slides?.find((s) => s.slide_number === 1)
    ?.slide_content_json || {
    slideNumber: 1,
    title: item.title,
    subtitle: item.topic,
    mainContent: "",
    bulletPoints: [],
    statistics: [],
    layoutType: "title",
    sourceKeys: [],
    speakerNotes: "",
  };

  const handleRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/presentations/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle.trim() }),
      });
      if (!res.ok) throw new Error("Rename failed");
      toast.success("Presentation renamed.");
      setRenameOpen(false);
      onRefresh();
    } catch {
      toast.error("Could not rename presentation.");
    } finally {
      setBusy(false);
    }
  };

  const handleDuplicate = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/presentations/${item.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "duplicate" }),
      });
      if (!res.ok) throw new Error("Duplicate failed");
      toast.success("Presentation duplicated.");
      onRefresh();
    } catch {
      toast.error("Could not duplicate presentation.");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/presentations/${item.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Presentation deleted.");
      setDeleteOpen(false);
      onRefresh();
    } catch {
      toast.error("Could not delete presentation.");
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async (format: "pptx" | "pdf") => {
    setExporting(format);
    try {
      const detailRes = await fetch(`/api/presentations/${item.id}`);
      if (!detailRes.ok) throw new Error("Failed to load presentation slides");
      const detail = await detailRes.json();

      const slides = (detail.slides || []).map(
        (s: { slide_content_json: SlideContent }) => s.slide_content_json
      );
      const sources = (detail.sources || []).map(
        (src: {
          source_key: string;
          source_url: string;
          source_title: string;
          publisher: string;
          authority_tier: string;
          credibility_score: number;
          publication_date: string | null;
          access_date: string;
          relevant_information: string;
          verified_claims: unknown[];
        }) => ({
          sourceKey: src.source_key,
          sourceUrl: src.source_url,
          sourceTitle: src.source_title,
          publisher: src.publisher,
          authorityTier: src.authority_tier,
          credibilityScore: src.credibility_score,
          publicationDate: src.publication_date,
          accessDate: src.access_date,
          relevantInformation: src.relevant_information,
          verifiedClaims: src.verified_claims || [],
        })
      );

      const expRes = await fetch(`/api/export/${format}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentationId: item.id,
          title: item.title,
          templateId: item.template_id,
          customization: item.customization,
          slides,
          sources,
        }),
      });
      if (!expRes.ok) {
        const errData = await expRes.json().catch(() => null);
        throw new Error(errData?.error?.message || `Failed to export ${format.toUpperCase()}`);
      }

      const blob = await expRes.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sanitizeFilename(item.title)}.${format}`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ${format.toUpperCase()} file.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Export failed");
    } finally {
      setExporting(null);
    }
  };

  const actionControls = (
    <div className="flex items-center gap-1">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" disabled={Boolean(exporting)}>
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => handleExport("pptx")}>
            <FileSpreadsheet className="h-4 w-4 text-primary" />
            <span>Download PowerPoint (.pptx)</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => handleExport("pdf")}>
            <FileText className="h-4 w-4 text-secondary" />
            <span>Download PDF (.pdf)</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8" disabled={busy}>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem asChild>
            <Link href={`/editor/${item.id}`}>
              <ExternalLink className="h-4 w-4" />
              <span>Open Editor</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => setRenameOpen(true)}>
            <Pencil className="h-4 w-4" />
            <span>Rename</span>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={handleDuplicate}>
            <Copy className="h-4 w-4" />
            <span>Duplicate</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => setDeleteOpen(true)}
            className="text-destructive focus:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );

  const dialogs = (
    <>
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Presentation</DialogTitle>
            <DialogDescription>Enter a new title for this presentation.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRename} className="space-y-4">
            <Input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
              autoFocus
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRenameOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={busy}>
                {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Title
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Presentation?</DialogTitle>
            <DialogDescription>
              This permanently removes &ldquo;{item.title}&rdquo;, its slides, and its stored research citations.
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Delete Permanently
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );

  if (viewMode === "list") {
    return (
      <>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-3.5 shadow-soft transition-colors hover:border-primary/40">
          <Link href={`/editor/${item.id}`} className="flex min-w-0 flex-1 items-center gap-4">
            <div className="w-28 shrink-0 overflow-hidden rounded-lg border border-border">
              <SlideCanvas
                slide={firstSlide}
                totalSlides={item.slide_count}
                templateId={item.template_id}
                customization={item.customization}
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold text-foreground">{item.title}</h3>
              <p className="mt-0.5 truncate text-xs text-muted">{item.topic}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                <Badge variant="neutral">{item.presentation_type}</Badge>
                <span>{item.slide_count} slides</span>
                <span>·</span>
                <span>Created {formatDate(item.created_at)}</span>
                <span>·</span>
                <span>Edited {formatRelativeTime(item.updated_at)}</span>
              </div>
            </div>
          </Link>
          {actionControls}
        </div>
        {dialogs}
      </>
    );
  }

  return (
    <>
      <div className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface shadow-soft transition-all hover:border-primary/50">
        <Link href={`/editor/${item.id}`} className="block border-b border-border">
          <SlideCanvas
            slide={firstSlide}
            totalSlides={item.slide_count}
            templateId={item.template_id}
            customization={item.customization}
          />
        </Link>
        <div className="flex flex-1 flex-col justify-between p-4">
          <div>
            <div className="flex items-start justify-between gap-2">
              <Link href={`/editor/${item.id}`} className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                  {item.title}
                </h3>
              </Link>
              {actionControls}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <Badge variant="neutral">{item.presentation_type}</Badge>
              <span className="text-xs text-muted">{item.slide_count} slides</span>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-[11px] text-muted">
            <span>Created {formatDate(item.created_at)}</span>
            <span>Modified {formatRelativeTime(item.updated_at)}</span>
          </div>
        </div>
      </div>
      {dialogs}
    </>
  );
}
