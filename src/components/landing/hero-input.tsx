"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FileUp, Globe2, Loader2, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ResearchDepth } from "@/types/presentation";
import { cn } from "@/lib/utils";

const EXAMPLE_TOPICS = [
  "The Future of Artificial Intelligence in Healthcare",
  "Global Grid Storage & Clean Energy Economics 2025",
  "CRISPR Gene Editing: Clinical Trials & Ethics",
  "Enterprise SaaS Go-To-Market Strategy",
];

const RESEARCH_MODES: { id: ResearchDepth; label: string; hint: string }[] = [
  { id: "quick", label: "Quick Research", hint: "Fast scan · ~6 sources" },
  { id: "standard", label: "Standard Research", hint: "Balanced · ~10 sources" },
  { id: "deep", label: "Deep Research", hint: "Cross-checked · ~15 sources" },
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
        "slideforge_uploaded_doc",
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
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-border bg-surface p-3 shadow-soft transition-shadow focus-within:border-primary/60"
      >
        <div className="flex items-center justify-between border-b border-border/70 px-3 pb-2.5 pt-1">
          <span className="text-xs font-medium text-muted">
            What would you like to present today?
          </span>
          <div className="flex items-center gap-1.5 text-xs text-secondary font-medium">
            <Globe2 className="h-3.5 w-3.5" />
            <span>
              {RESEARCH_MODES.find((m) => m.id === depth)?.label} Mode
            </span>
          </div>
        </div>

        <textarea
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          rows={2}
          placeholder="Example: The Future of Artificial Intelligence in Healthcare..."
          className="w-full resize-none bg-transparent px-3 py-3 text-base text-foreground placeholder:text-muted/65 focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 px-2 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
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
              <span>{uploadedFileName ? uploadedFileName : "Upload document"}</span>
            </Button>

            <div className="flex items-center rounded-lg border border-border bg-surface-muted p-0.5">
              {RESEARCH_MODES.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setDepth(mode.id)}
                  title={mode.hint}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    depth === mode.id
                      ? "bg-surface text-foreground shadow-xs"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  {mode.label.replace(" Research", "")}
                </button>
              ))}
            </div>
          </div>

          <Button type="submit" size="lg" className="h-10 px-5">
            <span>Generate Presentation</span>
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <span className="text-xs text-muted">Try an example:</span>
        {EXAMPLE_TOPICS.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => setTopic(ex)}
            className="rounded-full border border-border bg-surface px-3 py-1 text-xs text-muted transition-colors hover:border-primary/40 hover:text-foreground cursor-pointer"
          >
            {ex}
          </button>
        ))}
      </div>
    </div>
  );
}
