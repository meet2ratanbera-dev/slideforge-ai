"use client";

import * as React from "react";
import Link from "next/link";
import { Bookmark, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { BRAND } from "@/config/brand";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface SavedTemplate {
  id: string;
  name: string;
  base_template_id: string;
  customization: Record<string, unknown>;
  created_at: string;
}

export default function DashboardTemplatesPage() {
  const [saved, setSaved] = React.useState<SavedTemplate[]>([]);
  const [loading, setLoading] = React.useState(true);

  const loadSaved = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/saved-templates");
      if (res.ok) {
        const data = await res.json();
        setSaved(data.savedTemplates || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSaved();
  }, [loadSaved]);

  const handleSavePreset = async (tplId: string, tplName: string) => {
    try {
      const res = await fetch("/api/saved-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${tplName} Preset`,
          baseTemplateId: tplId,
          customization: {},
        }),
      });
      if (!res.ok) throw new Error("Failed to save template");
      toast.success(`Saved "${tplName}" to your templates.`);
      loadSaved();
    } catch {
      toast.error("Could not save template.");
    }
  };

  const handleDeleteSaved = async (id: string) => {
    try {
      const res = await fetch(`/api/saved-templates?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      toast.success("Removed saved template.");
      loadSaved();
    } catch {
      toast.error("Could not remove saved template.");
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Templates</h1>
        <p className="mt-1 text-sm text-muted">
          Choose from 10 built-in design systems or manage your saved presets.
        </p>
      </div>

      {/* Saved Custom Templates */}
      <section>
        <h2 className="mb-3 text-base font-semibold text-foreground">Your Saved Presets</h2>
        {loading ? (
          <div className="glass-surface-subtle flex h-24 items-center justify-center rounded-[18px]">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
          </div>
        ) : saved.length === 0 ? (
          <div className="glass-surface-subtle rounded-[18px] border-dashed p-6 text-sm text-muted">
            No saved presets yet. Bookmark any template below to pin it to your workspace.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {saved.map((st) => (
              <div
                key={st.id}
                className="glass-surface flex items-center justify-between rounded-[18px] p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-foreground">{st.name}</p>
                  <p className="text-xs text-muted">Base: {st.base_template_id}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/create?template=${st.base_template_id}`}>Use</Link>
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted hover:text-destructive"
                    onClick={() => handleDeleteSaved(st.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* All 10 Built-in Templates */}
      <section>
        <h2 className="mb-4 font-display text-base font-semibold text-foreground">
          All {BRAND.name} Styles (10)
        </h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {SLIDE_TEMPLATES.map((tpl) => (
            <div
              key={tpl.id}
              className="glass-surface flex flex-col overflow-hidden rounded-[20px]"
            >
              <div className="border-b border-border">
                <SlideCanvas
                  templateId={tpl.id}
                  totalSlides={10}
                  slide={{
                    slideNumber: 1,
                    title: tpl.name,
                    subtitle: tpl.typography.fontLabel,
                    mainContent: "",
                    bulletPoints: [],
                    statistics: [],
                    layoutType: "title",
                    sourceKeys: [],
                    speakerNotes: "",
                  }}
                />
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-foreground">{tpl.name}</h3>
                  <Badge variant="neutral">{tpl.category}</Badge>
                </div>
                <p className="mt-1.5 flex-1 text-xs text-muted">{tpl.description}</p>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <div className="flex items-center gap-1.5">
                    {[tpl.colors.background, tpl.colors.primary, tpl.colors.secondary].map((c, idx) => (
                      <span
                        key={idx}
                        className="h-3.5 w-3.5 rounded-full border border-border"
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      title="Save preset"
                      onClick={() => handleSavePreset(tpl.id, tpl.name)}
                    >
                      <Bookmark className="h-4 w-4" />
                    </Button>
                    <Button size="sm" asChild>
                      <Link href={`/create?template=${tpl.id}`}>Use Template</Link>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
