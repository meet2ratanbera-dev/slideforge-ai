"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, FileUp, Globe2, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/config/brand";
import { GlassSurface } from "@/components/ui/glass";
import { Button } from "@/components/ui/button";
import type { ResearchDepth } from "@/types/presentation";
import { cn } from "@/lib/utils";

const EXAMPLE_TOPICS = [
  "Artificial Intelligence in Clinical Diagnostics",
  "Grid Storage & Clean Energy Economics",
  "Enterprise SaaS Go-To-Market Strategy",
];

const RESEARCH_MODES: { id: ResearchDepth; label: string; hint: string }[] = [
  { id: "quick", label: "Quick", hint: "Fast scan · ~6 sources" },
  { id: "standard", label: "Standard", hint: "Balanced · ~10 sources" },
  { id: "deep", label: "Deep", hint: "Cross-checked · ~15 sources" },
];

export function HeroInput({ isAuthenticated }: { isAuthenticated: boolean }) {
  const router = useRouter();
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [topic, setTopic] = React.useState("");
  const [depth, setDepth] = React.useState<ResearchDepth>("standard");
  const [uploading, setUploading] = React.useState(false);
  const [uploadedFileName, setUploadedFileName] = React.useState<string | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/parse-document", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error?.message || "Failed to parse document");
      }
      sessionStorage.setItem(
        BRAND.storage.sessionUploadKey,
        JSON.stringify({ fileName: data.fileName, text: data.text })
      );
      setUploadedFileName(data.fileName);
      if (!topic.trim()) {
        setTopic(data.fileName.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
      }
      toast.success(`Extracted ${data.charCount.toLocaleString()} characters from ${data.fileName}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not read file");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTopic = topic.trim();
    if (!cleanTopic) {
      toast.error("Please enter a presentation topic or upload a source document.");
      return;
    }

    const params = new URLSearchParams({ topic: cleanTopic, depth });
    const target = `/create?${params.toString()}`;
    if (!isAuthenticated) {
      router.push(`/auth/login?next=${encodeURIComponent(target)}`);
      return;
    }
    router.push(target);
  };

  return (
    <div className="mx-auto mt-9 w-full max-w-3xl">
      <GlassSurface variant="elevated" spotlight className="rounded-[20px] p-3">
        <form onSubmit={handleSubmit}>
          <div className="flex items-center justify-between border-b border-border/70 px-3 pb-2.5 pt-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
              Prompt or Document Brief
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-secondary">
              <Globe2 className="h-3.5 w-3.5" />
              {RESEARCH_MODES.find((m) => m.id === depth)?.hint}
            </span>
          </div>

          <label htmlFor="hero-topic-input" className="sr-only">
            Presentation topic
          </label>
          <textarea
            id="hero-topic-input"
            suppressHydrationWarning
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            rows={2}
            placeholder="Enter a topic, thesis, or strategic brief (e.g., Grid-Scale Battery Storage Economics 2026)..."
            className="w-full resize-none bg-transparent px-3 py-3 text-sm text-foreground placeholder:text-muted/75 focus:outline-none sm:text-base"
          />

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border/70 px-2 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                suppressHydrationWarning
                accept=".pdf,.docx,.txt,.md"
                onChange={handleFileUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : uploadedFileName ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                ) : (
                  <FileUp className="h-3.5 w-3.5" />
                )}
                <span className="max-w-[140px] truncate">
                  {uploadedFileName || "Attach PDF / DOCX"}
                </span>
              </Button>

              <div
                role="group"
                aria-label="Research depth"
                className="flex items-center rounded-xl border border-border bg-surface-muted p-0.5"
              >
                {RESEARCH_MODES.map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    suppressHydrationWarning
                    onClick={() => setDepth(mode.id)}
                    title={mode.hint}
                    className={cn(
                      "rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer",
                      depth === mode.id
                        ? "bg-surface text-foreground shadow-xs"
                        : "text-muted hover:text-foreground"
                    )}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            <Button type="submit" size="sm" className="h-9 px-4">
              <span>Draft Presentation</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </form>
      </GlassSurface>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
          Samples:
        </span>
        {EXAMPLE_TOPICS.map((ex) => (
          <button
            key={ex}
            type="button"
            suppressHydrationWarning
            onClick={() => setTopic(ex)}
            className="glass-surface-subtle rounded-lg px-3 py-1 text-xs text-muted transition-all hover:border-primary/50 hover:text-foreground cursor-pointer"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
