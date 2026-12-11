"use client";

import * as React from "react";
import {
  ArrowLeftRight,
  BarChart3,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  Library,
  Loader2,
  Network,
  Palette,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import {
  ALL_SLIDE_LAYOUTS,
  type ChartType,
  type DiagramCategory,
  type DiagramEngineType,
  type DiagramSpec,
  type PresentationCustomization,
  type ResearchSource,
  type SlideContent,
  type SlideLayoutType,
  type VisualAssetRecord,
} from "@/types/presentation";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

type AIAction =
  | "rewrite"
  | "professional"
  | "simplify"
  | "expand"
  | "shorten"
  | "change_layout"
  | "image_suggestion"
  | "improve_design"
  | "regenerate_slide"
  | "regenerate_diagram"
  | "change_diagram_type";

const DIAGRAM_CATEGORIES: { value: DiagramCategory; label: string }[] = [
  { value: "flowchart", label: "Flowchart" },
  { value: "process", label: "Process Flow" },
  { value: "architecture", label: "Architecture Diagram" },
  { value: "mind_map", label: "Mind Map" },
  { value: "concept_map", label: "Concept Map" },
  { value: "cycle", label: "Cycle Diagram" },
  { value: "hierarchy", label: "Hierarchy Diagram" },
  { value: "network", label: "Network Diagram" },
  { value: "decision_tree", label: "Decision Tree" },
  { value: "comparison", label: "Comparison Visual" },
  { value: "infographic", label: "Infographic" },
  { value: "technical_illustration", label: "Technical Illustration" },
];

const DIAGRAM_ENGINES: { value: DiagramEngineType; label: string }[] = [
  { value: "mermaid", label: "Mermaid.js" },
  { value: "d2", label: "D2 Architecture" },
  { value: "excalidraw", label: "Excalidraw Sketch" },
  { value: "svg", label: "Custom SVG" },
];

const CHART_TYPES: { value: ChartType; label: string }[] = [
  { value: "bar", label: "Bar Chart" },
  { value: "horizontal_bar", label: "Horizontal Bar" },
  { value: "line", label: "Line Chart" },
  { value: "area", label: "Area Chart" },
  { value: "pie", label: "Pie Chart" },
  { value: "doughnut", label: "Doughnut Chart" },
  { value: "scatter", label: "Scatter Plot" },
  { value: "radar", label: "Radar Chart" },
];

export function RightInspector({
  presentationId,
  slide,
  allSlides = [],
  templateId,
  customization,
  sources,
  topic,
  language,
  onUpdateSlide,
  onChangeTemplate,
  onChangeCustomization,
}: {
  presentationId: string;
  slide: SlideContent;
  allSlides?: SlideContent[];
  templateId: string;
  customization: Partial<PresentationCustomization>;
  sources: ResearchSource[];
  topic: string;
  language: string;
  onUpdateSlide: (updated: SlideContent) => void;
  onChangeTemplate: (id: string) => void;
  onChangeCustomization: (patch: Partial<PresentationCustomization>) => void;
}) {
  const [aiBusy, setAiBusy] = React.useState<string | null>(null);
  const [targetLayout, setTargetLayout] = React.useState<SlideLayoutType>(slide.layoutType);
  const [uploadingImage, setUploadingImage] = React.useState(false);
  const [resolvingImage, setResolvingImage] = React.useState(false);
  const [rebuildingDiagram, setRebuildingDiagram] = React.useState(false);
  const [savedAssets, setSavedAssets] = React.useState<VisualAssetRecord[]>([]);
  const imageFileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setTargetLayout(slide.layoutType);
  }, [slide.layoutType, slide.slideNumber]);

  React.useEffect(() => {
    fetch("/api/visuals/diagram")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.assets) setSavedAssets(d.assets);
      })
      .catch(() => {});
  }, [presentationId]);

  const runAiAction = async (
    action: AIAction,
    opts?: {
      layoutOverride?: SlideLayoutType;
      diagramType?: DiagramCategory;
      diagramEngine?: DiagramEngineType;
    }
  ) => {
    setAiBusy(action);
    try {
      const res = await fetch("/api/slides/ai-edit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          presentationId,
          action,
          targetLayout: opts?.layoutOverride,
          targetDiagramType: opts?.diagramType,
          targetDiagramEngine: opts?.diagramEngine,
          templateId,
          slide,
          topic,
          sources,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "AI edit failed");
      onUpdateSlide(data.slide);
      toast.success("Slide updated.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not run AI tool");
    } finally {
      setAiBusy(null);
    }
  };

  const rebuildDiagramSpec = async (nextSpec: DiagramSpec) => {
    setRebuildingDiagram(true);
    try {
      const res = await fetch("/api/visuals/diagram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          diagramType: nextSpec.diagramType,
          engine: nextSpec.engine,
          title: nextSpec.title || slide.title,
          caption: nextSpec.caption,
          direction: nextSpec.direction,
          templateId,
          primaryColor: nextSpec.themeColors?.primary || customization.primaryColor,
          secondaryColor: nextSpec.themeColors?.secondary || customization.secondaryColor,
          nodes: nextSpec.nodes,
          edges: nextSpec.edges,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Failed to update diagram");
      onUpdateSlide({ ...slide, diagramSpec: data.diagramSpec });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Diagram update failed");
    } finally {
      setRebuildingDiagram(false);
    }
  };

  const handleResolveImage = async () => {
    setResolvingImage(true);
    try {
      const res = await fetch("/api/visuals/resolve-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: slide.imageSuggestion?.query || slide.title,
          title: slide.title,
          caption: slide.imageSuggestion?.caption,
          templateId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Image lookup failed");
      const asset = data.asset;
      onUpdateSlide({
        ...slide,
        imageSuggestion: {
          query: slide.imageSuggestion?.query || slide.title,
          caption: asset.caption || slide.imageSuggestion?.caption || "",
          imageUrl: asset.imageUrl,
          svgMarkup: asset.svgMarkup,
          altText: asset.altText,
          provider: asset.provider,
          attribution: asset.attribution,
          attributionUrl: asset.attributionUrl,
          aspectRatio: asset.aspectRatio,
        },
      });
      toast.success("Visual asset refreshed.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to refresh visual");
    } finally {
      setResolvingImage(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("presentationId", presentationId);
      const res = await fetch("/api/upload-image", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Upload failed");
      onUpdateSlide({
        ...slide,
        imageSuggestion: {
          query: slide.imageSuggestion?.query || file.name,
          caption: slide.imageSuggestion?.caption || "",
          imageUrl: data.url,
          svgMarkup: undefined,
          altText: file.name,
          provider: "upload",
        },
      });
      toast.success("Image attached to slide.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const ensureChartSpec = () =>
    slide.chartSpec || {
      type: "bar" as const,
      title: "Comparison Chart",
      unit: "%",
      labels: ["Category A", "Category B", "Category C"],
      datasets: [{ label: "Value", data: [42, 68, 55] }],
    };

  // Aggregate Visual Library items from current deck + saved DB assets
  const deckVisuals = React.useMemo(() => {
    const items: {
      id: string;
      kind: "diagram" | "chart" | "image";
      title: string;
      subtitle: string;
      diagramSpec?: DiagramSpec;
      chartSpec?: SlideContent["chartSpec"];
      imageSuggestion?: SlideContent["imageSuggestion"];
    }[] = [];
    for (const sl of allSlides) {
      if (sl.diagramSpec) {
        items.push({
          id: `d-${sl.slideNumber}`,
          kind: "diagram",
          title: sl.diagramSpec.title || sl.title,
          subtitle: `Slide ${sl.slideNumber} · ${sl.diagramSpec.diagramType} (${sl.diagramSpec.engine})`,
          diagramSpec: sl.diagramSpec,
        });
      }
      if (sl.chartSpec) {
        items.push({
          id: `c-${sl.slideNumber}`,
          kind: "chart",
          title: sl.chartSpec.title,
          subtitle: `Slide ${sl.slideNumber} · ${sl.chartSpec.type} chart`,
          chartSpec: sl.chartSpec,
        });
      }
      if (sl.imageSuggestion && (sl.imageSuggestion.imageUrl || sl.imageSuggestion.svgMarkup)) {
        items.push({
          id: `i-${sl.slideNumber}`,
          kind: "image",
          title: sl.imageSuggestion.caption || sl.title,
          subtitle: `Slide ${sl.slideNumber} · ${sl.imageSuggestion.provider || "visual"}`,
          imageSuggestion: sl.imageSuggestion,
        });
      }
    }
    return items;
  }, [allSlides]);

  return (
    <aside className="glass-surface flex h-full w-full flex-col rounded-none border-y-0 border-r-0 lg:w-84 xl:w-92">
      <Tabs defaultValue="ai" className="flex h-full flex-col">
        <div className="border-b border-border px-3 py-2">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="layout" title="Layouts">
              <LayoutGrid className="h-3.5 w-3.5" />
            </TabsTrigger>
            <TabsTrigger value="theme" title="Templates & Colors">
              <Palette className="h-3.5 w-3.5" />
            </TabsTrigger>
            <TabsTrigger value="media" title="Diagrams, Charts & Images">
              <BarChart3 className="h-3.5 w-3.5" />
            </TabsTrigger>
            <TabsTrigger value="ai" title="AI Tools & Sources">
              <Sparkles className="h-3.5 w-3.5" />
            </TabsTrigger>
            <TabsTrigger value="library" title="Visual Library">
              <Library className="h-3.5 w-3.5" />
            </TabsTrigger>
          </TabsList>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {/* LAYOUT TAB */}
          <TabsContent value="layout" className="mt-0 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Slide Layout ({ALL_SLIDE_LAYOUTS.length})
              </p>
              {slide.layoutScore && (
                <Badge variant={slide.layoutScore.overall >= 75 ? "teal" : "neutral"}>
                  Score {slide.layoutScore.overall}/100
                </Badge>
              )}
            </div>

            <div className="flex items-center justify-between rounded-lg border border-border bg-surface-muted/50 px-3 py-2">
              <span className="text-xs text-muted">Media Arrangement</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="h-7 px-2 text-xs"
                onClick={() =>
                  onUpdateSlide({
                    ...slide,
                    visualArrangement:
                      slide.visualArrangement === "media_left" ? "media_right" : "media_left",
                  })
                }
              >
                <ArrowLeftRight className="h-3 w-3" />
                <span>{slide.visualArrangement === "media_left" ? "Media Left" : "Media Right"}</span>
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              {ALL_SLIDE_LAYOUTS.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => onUpdateSlide({ ...slide, layoutType: l.value })}
                  className={cn(
                    "flex flex-col rounded-lg border px-3 py-2 text-left transition-colors cursor-pointer",
                    slide.layoutType === l.value
                      ? "border-primary bg-primary/10"
                      : "border-border hover:border-primary/40"
                  )}
                >
                  <span className="text-xs font-semibold text-foreground">{l.label}</span>
                  <span className="text-[11px] text-muted">{l.description}</span>
                </button>
              ))}
            </div>
          </TabsContent>

          {/* THEME TAB */}
          <TabsContent value="theme" className="mt-0 space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                Deck Template
              </p>
              <Select value={templateId} onValueChange={onChangeTemplate}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SLIDE_TEMPLATES.map((t) => (
                    <SelectItem key={t.id} value={t.id}>
                      {t.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Deck Colours
              </p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] text-muted">Primary</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={customization.primaryColor || "#496BFF"}
                      onChange={(e) => onChangeCustomization({ primaryColor: e.target.value })}
                      className="h-8 w-10 cursor-pointer rounded border border-border bg-surface p-0.5"
                    />
                    <Input
                      value={customization.primaryColor || "#496BFF"}
                      onChange={(e) => onChangeCustomization({ primaryColor: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-muted">Secondary</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={customization.secondaryColor || "#56A69B"}
                      onChange={(e) => onChangeCustomization({ secondaryColor: e.target.value })}
                      className="h-8 w-10 cursor-pointer rounded border border-border bg-surface p-0.5"
                    />
                    <Input
                      value={customization.secondaryColor || "#56A69B"}
                      onChange={(e) => onChangeCustomization({ secondaryColor: e.target.value })}
                      className="h-8 text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                This Slide Overrides
              </p>
              <div>
                <label className="mb-1 block text-[11px] text-muted">Background Color</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={slide.styleOverrides?.backgroundColor || "#F8F8F5"}
                    onChange={(e) =>
                      onUpdateSlide({
                        ...slide,
                        styleOverrides: {
                          ...slide.styleOverrides,
                          backgroundColor: e.target.value,
                        },
                      })
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-border bg-surface p-0.5"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      onUpdateSlide({
                        ...slide,
                        styleOverrides: undefined,
                      })
                    }
                  >
                    Reset Slide Theme
                  </Button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] text-muted">Heading Font</label>
                <Select
                  value={slide.styleOverrides?.fontFamily || customization.fontFamily || "Inter"}
                  onValueChange={(fontFamily) =>
                    onUpdateSlide({
                      ...slide,
                      styleOverrides: { ...slide.styleOverrides, fontFamily },
                    })
                  }
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Inter", "Plus Jakarta Sans", "Manrope", "Georgia", "Arial", "Calibri"].map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>

          {/* VISUALS, DIAGRAMS, CHARTS & IMAGES TAB */}
          <TabsContent value="media" className="mt-0 space-y-5">
            {/* Diagram Studio */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Network className="h-3.5 w-3.5 text-primary" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Diagram Engine
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  disabled={Boolean(aiBusy)}
                  onClick={() => runAiAction("regenerate_diagram")}
                >
                  {aiBusy === "regenerate_diagram" ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  <span>{slide.diagramSpec ? "Regenerate" : "Generate"}</span>
                </Button>
              </div>

              {slide.diagramSpec && (
                <div className="space-y-2.5 rounded-xl border border-border bg-surface-muted/40 p-3">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10px] text-muted">Diagram Type</label>
                      <Select
                        value={slide.diagramSpec.diagramType}
                        onValueChange={(val) =>
                          rebuildDiagramSpec({
                            ...slide.diagramSpec!,
                            diagramType: val as DiagramCategory,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DIAGRAM_CATEGORIES.map((c) => (
                            <SelectItem key={c.value} value={c.value}>
                              {c.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="mb-1 block text-[10px] text-muted">Renderer</label>
                      <Select
                        value={slide.diagramSpec.engine}
                        onValueChange={(val) =>
                          rebuildDiagramSpec({
                            ...slide.diagramSpec!,
                            engine: val as DiagramEngineType,
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {DIAGRAM_ENGINES.map((e) => (
                            <SelectItem key={e.value} value={e.value}>
                              {e.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[10px] text-muted">Node Accent</label>
                      <input
                        type="color"
                        value={slide.diagramSpec.themeColors?.primary || customization.primaryColor || "#496BFF"}
                        onChange={(e) =>
                          rebuildDiagramSpec({
                            ...slide.diagramSpec!,
                            themeColors: {
                              ...slide.diagramSpec!.themeColors,
                              primary: e.target.value,
                            },
                          })
                        }
                        className="h-7 w-full cursor-pointer rounded border border-border bg-surface p-0.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] text-muted">Secondary Accent</label>
                      <input
                        type="color"
                        value={slide.diagramSpec.themeColors?.secondary || customization.secondaryColor || "#56A69B"}
                        onChange={(e) =>
                          rebuildDiagramSpec({
                            ...slide.diagramSpec!,
                            themeColors: {
                              ...slide.diagramSpec!.themeColors,
                              secondary: e.target.value,
                            },
                          })
                        }
                        className="h-7 w-full cursor-pointer rounded border border-border bg-surface p-0.5"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-medium text-muted">
                      Edit Node Labels ({slide.diagramSpec.nodes.length})
                    </label>
                    {slide.diagramSpec.nodes.map((node, idx) => (
                      <Input
                        key={node.id}
                        value={node.label}
                        onChange={(e) => {
                          const nextNodes = [...slide.diagramSpec!.nodes];
                          nextNodes[idx] = { ...node, label: e.target.value };
                          onUpdateSlide({
                            ...slide,
                            diagramSpec: { ...slide.diagramSpec!, nodes: nextNodes },
                          });
                        }}
                        onBlur={() => rebuildDiagramSpec(slide.diagramSpec!)}
                        className="h-7 text-xs"
                      />
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs"
                      disabled={rebuildingDiagram}
                      onClick={() =>
                        rebuildDiagramSpec({
                          ...slide.diagramSpec!,
                          direction: slide.diagramSpec!.direction === "TB" ? "LR" : "TB",
                        })
                      }
                    >
                      <Layers className="h-3 w-3" />
                      <span>Flip {slide.diagramSpec.direction === "TB" ? "LR" : "TB"}</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="h-7 px-2 text-xs text-destructive"
                      onClick={() => onUpdateSlide({ ...slide, diagramSpec: undefined })}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {/* Bullets Editor */}
            <div className="space-y-2 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Bullet Points
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  onClick={() =>
                    onUpdateSlide({
                      ...slide,
                      bulletPoints: [...slide.bulletPoints, "New supporting point"],
                    })
                  }
                >
                  <Plus className="h-3 w-3" /> Add
                </Button>
              </div>
              {slide.bulletPoints.map((bp, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <Input
                    value={bp}
                    onChange={(e) => {
                      const next = [...slide.bulletPoints];
                      next[i] = e.target.value;
                      onUpdateSlide({ ...slide, bulletPoints: next });
                    }}
                    className="h-8 text-xs"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted hover:text-destructive"
                    onClick={() =>
                      onUpdateSlide({
                        ...slide,
                        bulletPoints: slide.bulletPoints.filter((_, idx) => idx !== i),
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>

            {/* Image Controls */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-primary" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Slide Visual / Image
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  disabled={resolvingImage}
                  onClick={handleResolveImage}
                >
                  {resolvingImage ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3 w-3" />
                  )}
                  <span>Find Visual</span>
                </Button>
              </div>
              <Input
                value={slide.imageSuggestion?.query || ""}
                onChange={(e) =>
                  onUpdateSlide({
                    ...slide,
                    imageSuggestion: {
                      query: e.target.value,
                      caption: slide.imageSuggestion?.caption || "",
                      imageUrl: slide.imageSuggestion?.imageUrl,
                      svgMarkup: slide.imageSuggestion?.svgMarkup,
                    },
                  })
                }
                placeholder="Visual search query..."
                className="h-8 text-xs"
              />
              <Input
                value={slide.imageSuggestion?.imageUrl || ""}
                onChange={(e) =>
                  onUpdateSlide({
                    ...slide,
                    imageSuggestion: {
                      query: slide.imageSuggestion?.query || "Custom visual",
                      caption: slide.imageSuggestion?.caption || "",
                      imageUrl: e.target.value,
                      svgMarkup: e.target.value ? undefined : slide.imageSuggestion?.svgMarkup,
                    },
                  })
                }
                placeholder="Paste HTTPS image URL..."
                className="h-8 text-xs"
              />
              <Input
                value={slide.imageSuggestion?.caption || ""}
                onChange={(e) =>
                  onUpdateSlide({
                    ...slide,
                    imageSuggestion: {
                      query: slide.imageSuggestion?.query || "",
                      caption: e.target.value,
                      imageUrl: slide.imageSuggestion?.imageUrl,
                      svgMarkup: slide.imageSuggestion?.svgMarkup,
                    },
                  })
                }
                placeholder="Image caption..."
                className="h-8 text-xs"
              />
              <input
                ref={imageFileRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageUpload}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                disabled={uploadingImage}
                onClick={() => imageFileRef.current?.click()}
              >
                {uploadingImage ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                <span>Upload Image to Storage</span>
              </Button>
            </div>

            {/* Chart Editor */}
            <div className="space-y-2.5 border-t border-border pt-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Chart Data
                </p>
                {!slide.chartSpec && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-xs"
                    onClick={() =>
                      onUpdateSlide({
                        ...slide,
                        layoutType: "data_visualization",
                        chartSpec: ensureChartSpec(),
                      })
                    }
                  >
                    Add Chart
                  </Button>
                )}
              </div>

              {slide.chartSpec && (
                <div className="space-y-2.5">
                  <Select
                    value={slide.chartSpec.type}
                    onValueChange={(t) => {
                      const spec = ensureChartSpec();
                      onUpdateSlide({
                        ...slide,
                        layoutType:
                          t === "line"
                            ? "line_chart"
                            : t === "pie"
                            ? "pie_chart"
                            : t === "bar"
                            ? "bar_chart"
                            : "data_visualization",
                        chartSpec: { ...spec, type: t as ChartType },
                      });
                    }}
                  >
                    <SelectTrigger className="h-8 text-xs">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CHART_TYPES.map((ct) => (
                        <SelectItem key={ct.value} value={ct.value}>
                          {ct.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    value={slide.chartSpec.title}
                    onChange={(e) =>
                      onUpdateSlide({
                        ...slide,
                        chartSpec: { ...ensureChartSpec(), title: e.target.value },
                      })
                    }
                    placeholder="Chart title"
                    className="h-8 text-xs"
                  />

                  <div className="space-y-1.5">
                    {slide.chartSpec.labels.map((lbl, idx) => (
                      <div key={idx} className="grid grid-cols-12 gap-1.5">
                        <Input
                          value={lbl}
                          onChange={(e) => {
                            const spec = ensureChartSpec();
                            const nextLabels = [...spec.labels];
                            nextLabels[idx] = e.target.value;
                            onUpdateSlide({
                              ...slide,
                              chartSpec: { ...spec, labels: nextLabels },
                            });
                          }}
                          className="col-span-7 h-8 text-xs"
                        />
                        <Input
                          type="number"
                          value={slide.chartSpec?.datasets[0]?.data[idx] ?? 0}
                          onChange={(e) => {
                            const spec = ensureChartSpec();
                            const nextDs = [...spec.datasets];
                            const nextData = [...nextDs[0].data];
                            nextData[idx] = Number(e.target.value) || 0;
                            nextDs[0] = { ...nextDs[0], data: nextData };
                            onUpdateSlide({
                              ...slide,
                              chartSpec: { ...spec, datasets: nextDs },
                            });
                          }}
                          className="col-span-5 h-8 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </TabsContent>

          {/* AI EDITING TOOLS & SOURCES TAB */}
          <TabsContent value="ai" className="mt-0 space-y-5">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                AI Slide Assistant
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {(
                  [
                    { id: "rewrite", label: "Rewrite this slide" },
                    { id: "regenerate_slide", label: "Regenerate entire slide" },
                    { id: "professional", label: "Make it more professional" },
                    { id: "simplify", label: "Simplify content" },
                    { id: "expand", label: "Add more information" },
                    { id: "shorten", label: "Shorten text" },
                    { id: "regenerate_diagram", label: "Generate / refresh diagram" },
                    { id: "image_suggestion", label: "Regenerate visual / image" },
                    { id: "improve_design", label: "Improve visual design" },
                  ] as const
                ).map((act) => (
                  <Button
                    key={act.id}
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={Boolean(aiBusy)}
                    onClick={() => runAiAction(act.id)}
                    className="justify-start text-xs"
                  >
                    {aiBusy === act.id ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                    )}
                    <span>{act.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                AI Layout Restructure
              </p>
              <Select
                value={targetLayout}
                onValueChange={(v) => setTargetLayout(v as SlideLayoutType)}
              >
                <SelectTrigger className="h-8 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ALL_SLIDE_LAYOUTS.map((l) => (
                    <SelectItem key={l.value} value={l.value}>
                      {l.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button
                type="button"
                size="sm"
                className="w-full"
                disabled={Boolean(aiBusy)}
                onClick={() => runAiAction("change_layout", { layoutOverride: targetLayout })}
              >
                {aiBusy === "change_layout" && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Convert Layout with AI</span>
              </Button>
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Speaker Notes
              </p>
              <Textarea
                value={slide.speakerNotes}
                onChange={(e) => onUpdateSlide({ ...slide, speakerNotes: e.target.value })}
                rows={4}
                className="text-xs"
                placeholder="Add presenter talking notes..."
              />
            </div>

            <div className="space-y-2 border-t border-border pt-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Linked Sources ({sources.length})
              </p>
              {sources.length === 0 ? (
                <p className="text-xs text-muted">No verified sources attached.</p>
              ) : (
                <div className="space-y-2">
                  {sources.map((src) => (
                    <a
                      key={src.sourceKey}
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg border border-border bg-surface-muted/60 p-2.5 text-xs hover:border-primary/40"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <Badge variant="default">[{src.sourceKey}]</Badge>
                        <ExternalLink className="h-3 w-3 text-muted" />
                      </div>
                      <p className="mt-1 font-medium text-foreground line-clamp-2">
                        {src.sourceTitle}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {src.publisher} {src.publicationDate ? `· ${src.publicationDate}` : ""}
                      </p>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* VISUAL LIBRARY TAB */}
          <TabsContent value="library" className="mt-0 space-y-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Deck Visual Library ({deckVisuals.length})
              </p>
              <p className="mt-1 text-[11px] text-muted">
                Reuse generated diagrams, charts, and illustrations across any slide.
              </p>
            </div>

            {deckVisuals.length === 0 && savedAssets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted">
                No diagrams, charts, or images in this deck yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {deckVisuals.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-surface-muted/40 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Badge variant="neutral" className="mb-1 text-[10px]">
                          {item.kind}
                        </Badge>
                        <p className="truncate text-xs font-semibold text-foreground">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-muted">{item.subtitle}</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 shrink-0 px-2 text-xs"
                        onClick={() => {
                          if (item.diagramSpec) {
                            onUpdateSlide({
                              ...slide,
                              diagramSpec: JSON.parse(JSON.stringify(item.diagramSpec)),
                              layoutType:
                                slide.layoutType === "title"
                                  ? "technical_diagram"
                                  : slide.layoutType,
                            });
                          } else if (item.chartSpec) {
                            onUpdateSlide({
                              ...slide,
                              chartSpec: JSON.parse(JSON.stringify(item.chartSpec)),
                              layoutType: "data_visualization",
                            });
                          } else if (item.imageSuggestion) {
                            onUpdateSlide({
                              ...slide,
                              imageSuggestion: JSON.parse(JSON.stringify(item.imageSuggestion)),
                              layoutType:
                                slide.layoutType === "title" ? "text_image" : slide.layoutType,
                            });
                          }
                          toast.success(`Applied "${item.title}" to Slide ${slide.slideNumber}`);
                        }}
                      >
                        Apply
                      </Button>
                    </div>
                  </div>
                ))}

                {savedAssets.map((asset) => (
                  <div
                    key={asset.id}
                    className="rounded-xl border border-border bg-surface p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <Badge variant="teal" className="mb-1 text-[10px]">
                          Saved {asset.assetType}
                        </Badge>
                        <p className="truncate text-xs font-semibold text-foreground">
                          {asset.title}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        className="h-7 shrink-0 px-2 text-xs"
                        onClick={() => {
                          if (asset.assetType === "diagram") {
                            onUpdateSlide({
                              ...slide,
                              diagramSpec: asset.specJson as unknown as DiagramSpec,
                            });
                          } else if (asset.assetType === "chart") {
                            onUpdateSlide({
                              ...slide,
                              chartSpec: asset.specJson as unknown as SlideContent["chartSpec"],
                              layoutType: "data_visualization",
                            });
                          } else {
                            onUpdateSlide({
                              ...slide,
                              imageSuggestion:
                                asset.specJson as unknown as SlideContent["imageSuggestion"],
                            });
                          }
                          toast.success("Reused asset from Visual Library.");
                        }}
                      >
                        Reuse
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </div>
      </Tabs>
    </aside>
  );
}
