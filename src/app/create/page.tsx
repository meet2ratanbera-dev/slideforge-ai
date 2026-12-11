"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  FileUp,
  Globe2,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  ALL_SLIDE_LAYOUTS,
  type AudienceLevel,
  type ChartUsage,
  type CitationStyle,
  type ContentDensity,
  type ImageUsage,
  type PresentationConfigInput,
  type PresentationOutline,
  type PresentationType,
  type ResearchDepth,
  type ResearchProgressEvent,
  type ResearchSource,
  type SlideLayoutType,
} from "@/types/presentation";
import { SLIDE_TEMPLATES, getTemplateById } from "@/lib/slides/templates";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { ResearchProgressPanel } from "@/components/wizard/research-progress";
import { authorityTierLabel } from "@/lib/research/citations";
import { BRAND } from "@/config/brand";
import { AmbientBackdrop } from "@/components/ui/glass";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

const STEPS = [
  { num: 1, title: "Topic & Context" },
  { num: 2, title: "Presentation Type" },
  { num: 3, title: "Slide Count" },
  { num: 4, title: "Design Template" },
  { num: 5, title: "Customization" },
  { num: 6, title: "Research Depth" },
  { num: 7, title: "Review Outline" },
];

const PRESENTATION_TYPES: { id: PresentationType; desc: string }[] = [
  { id: "Business", desc: "Strategy reviews, market sizing, and executive decisions" },
  { id: "Research", desc: "Evidence synthesis, methodologies, and empirical findings" },
  { id: "Academic", desc: "Lectures, literature reviews, and thesis defenses" },
  { id: "Corporate", desc: "Quarterly updates, board decks, and operational briefings" },
  { id: "Educational", desc: "Clear concept breakdowns and structured learning" },
  { id: "Project Presentation", desc: "Milestones, architecture, risks, and deliverables" },
  { id: "Marketing", desc: "Campaign strategy, positioning, and growth metrics" },
  { id: "General", desc: "Versatile storytelling for any general audience" },
];

const SLIDE_COUNTS = [5, 8, 10, 12, 15, 20];

const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Italian",
  "Japanese",
  "Hindi",
];

function CreateWizardInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const initialTopic = searchParams.get("topic") || "";
  const initialTemplate = searchParams.get("template") || "swiss-editorial";
  const initialType = (searchParams.get("type") as PresentationType) || "Business";
  const initialSlides = Number(searchParams.get("slides")) || 10;
  const initialDepth = (searchParams.get("depth") as ResearchDepth) || "standard";

  const defaultTpl = getTemplateById(initialTemplate);

  const [step, setStep] = React.useState(1);
  const [topic, setTopic] = React.useState(initialTopic);
  const [description, setDescription] = React.useState("");
  const [additionalInstructions, setAdditionalInstructions] = React.useState("");
  const [referenceUrl, setReferenceUrl] = React.useState("");
  const [uploadedDocName, setUploadedDocName] = React.useState<string | undefined>(undefined);
  const [uploadedDocText, setUploadedDocText] = React.useState<string | undefined>(undefined);
  const [uploadingDoc, setUploadingDoc] = React.useState(false);

  const [presentationType, setPresentationType] = React.useState<PresentationType>(initialType);
  const [slideCount, setSlideCount] = React.useState<number>(initialSlides);
  const [customCountMode, setCustomCountMode] = React.useState(!SLIDE_COUNTS.includes(initialSlides));
  const [templateId, setTemplateId] = React.useState(defaultTpl.id);

  const [primaryColor, setPrimaryColor] = React.useState(defaultTpl.colors.primary);
  const [secondaryColor, setSecondaryColor] = React.useState(defaultTpl.colors.secondary);
  const [fontFamily, setFontFamily] = React.useState("Inter");
  const [language, setLanguage] = React.useState("English");
  const [audienceLevel, setAudienceLevel] = React.useState<AudienceLevel>("Executive");
  const [contentDensity, setContentDensity] = React.useState<ContentDensity>("balanced");
  const [imageUsage, setImageUsage] = React.useState<ImageUsage>("balanced");
  const [chartUsage, setChartUsage] = React.useState<ChartUsage>("auto");
  const [citationStyle, setCitationStyle] = React.useState<CitationStyle>("APA");
  const [includeReferencesSlide, setIncludeReferencesSlide] = React.useState(true);
  const [includeSpeakerNotes, setIncludeSpeakerNotes] = React.useState(true);

  const [researchDepth, setResearchDepth] = React.useState<ResearchDepth>(initialDepth);

  // Step 7 State
  const [isResearching, setIsResearching] = React.useState(false);
  const [isGeneratingDeck, setIsGeneratingDeck] = React.useState(false);
  const [topicAnalysis, setTopicAnalysis] = React.useState<PresentationOutline["topicAnalysis"] | null>(null);
  const [progressEvents, setProgressEvents] = React.useState<Record<string, ResearchProgressEvent>>({});
  const [pipelineError, setPipelineError] = React.useState<string | null>(null);
  const [sources, setSources] = React.useState<ResearchSource[]>([]);
  const [outline, setOutline] = React.useState<PresentationOutline | null>(null);

  // Load doc uploaded on Landing Hero if present
  React.useEffect(() => {
    try {
      const raw =
        sessionStorage.getItem(BRAND.storage.sessionUploadKey) ||
        sessionStorage.getItem(BRAND.storage.legacySessionUploadKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { fileName?: string; text?: string };
        if (parsed.fileName && parsed.text) {
          setUploadedDocName(parsed.fileName);
          setUploadedDocText(parsed.text);
        }
        sessionStorage.removeItem(BRAND.storage.sessionUploadKey);
        sessionStorage.removeItem(BRAND.storage.legacySessionUploadKey);
      }
    } catch {
      // Ignore storage read failure
    }
  }, []);

  const selectTemplate = (id: string) => {
    setTemplateId(id);
    const tpl = getTemplateById(id);
    setPrimaryColor(tpl.colors.primary);
    setSecondaryColor(tpl.colors.secondary);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDoc(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-document", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Failed to parse file");
      setUploadedDocName(data.fileName);
      setUploadedDocText(data.text);
      toast.success(`Loaded ${data.fileName} (${data.charCount.toLocaleString()} chars)`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "File upload failed");
    } finally {
      setUploadingDoc(false);
    }
  };

  const buildConfig = (): PresentationConfigInput => ({
    topic: topic.trim(),
    description: description.trim() || undefined,
    additionalInstructions: additionalInstructions.trim() || undefined,
    referenceUrl: referenceUrl.trim() || undefined,
    uploadedDocumentText: uploadedDocText,
    uploadedDocumentName: uploadedDocName,
    presentationType,
    slideCount: Math.max(3, Math.min(30, slideCount)),
    templateId,
    customization: {
      primaryColor,
      secondaryColor,
      fontFamily,
      language,
      audienceLevel,
      contentDensity,
      imageUsage,
      chartUsage,
      citationStyle,
      includeReferencesSlide,
      includeSpeakerNotes,
    },
    researchDepth,
  });

  const startResearchAndOutline = async () => {
    if (!topic.trim() || topic.trim().length < 3) {
      toast.error("Please enter a presentation topic (at least 3 characters).");
      setStep(1);
      return;
    }

    setStep(7);
    setIsResearching(true);
    setPipelineError(null);
    setProgressEvents({});
    setOutline(null);
    setSources([]);

    try {
      const response = await fetch("/api/research/outline", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildConfig()),
      });

      if (!response.ok || !response.body) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.error?.message || "Failed to start research pipeline.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const eventMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          const eventType = eventMatch[1].trim();
          const payload = JSON.parse(dataMatch[1]);

          if (eventType === "progress") {
            const ev = payload as ResearchProgressEvent;
            setProgressEvents((prev) => ({ ...prev, [ev.stage]: ev }));
          } else if (eventType === "complete") {
            setTopicAnalysis(payload.topicAnalysis || payload.outline?.topicAnalysis || null);
            setSources(payload.sources || []);
            setOutline(payload.outline || null);
          } else if (eventType === "error") {
            throw new Error(payload.message || "Research failed.");
          }
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Research pipeline failed.";
      setPipelineError(msg);
      toast.error(msg);
    } finally {
      setIsResearching(false);
    }
  };

  const handleApproveAndGenerate = async () => {
    if (!outline) return;
    setIsGeneratingDeck(true);
    setPipelineError(null);
    setProgressEvents((prev) => ({
      ...prev,
      writing_slides: {
        stage: "writing_slides",
        stepNumber: "04",
        label: "Writing slide content",
        detail: `Initializing slide-by-slide authoring for ${outline.slides.length} slides...`,
        status: "active",
        totalSlides: outline.slides.length,
        sourcesFound: sources.length,
      },
    }));

    try {
      const res = await fetch("/api/presentations?stream=true", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "text/event-stream",
        },
        body: JSON.stringify({
          config: buildConfig(),
          outline,
          sources,
        }),
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.error?.message || "Failed to generate slides.");
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let createdId: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const eventMatch = chunk.match(/^event:\s*(.+)$/m);
          const dataMatch = chunk.match(/^data:\s*(.+)$/m);
          if (!eventMatch || !dataMatch) continue;

          const eventType = eventMatch[1].trim();
          const payload = JSON.parse(dataMatch[1]);

          if (eventType === "progress") {
            const ev = payload as ResearchProgressEvent;
            setProgressEvents((prev) => ({ ...prev, [ev.stage]: ev }));
          } else if (eventType === "complete") {
            createdId = payload.id;
          } else if (eventType === "error") {
            throw new Error(payload.message || "Slide generation failed.");
          }
        }
      }

      if (!createdId) {
        throw new Error("Generation finished without a presentation ID.");
      }

      toast.success("Presentation generated and verified!");
      router.push(`/editor/${createdId}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Slide generation failed.";
      setPipelineError(msg);
      toast.error(msg);
      setIsGeneratingDeck(false);
    }
  };

  const updateOutlineSlide = (index: number, patch: Partial<PresentationOutline["slides"][number]>) => {
    if (!outline) return;
    const nextSlides = [...outline.slides];
    nextSlides[index] = { ...nextSlides[index], ...patch };
    setOutline({ ...outline, slides: nextSlides });
  };

  const addOutlineSlide = () => {
    if (!outline) return;
    const nextNum = outline.slides.length + 1;
    setOutline({
      ...outline,
      slides: [
        ...outline.slides,
        {
          slideNumber: nextNum,
          title: `New Slide ${nextNum}`,
          layoutType: "text_image",
          keyPoints: ["Key supporting point"],
          sourceKeys: [],
        },
      ],
    });
  };

  const removeOutlineSlide = (index: number) => {
    if (!outline || outline.slides.length <= 3) return;
    const filtered = outline.slides
      .filter((_, i) => i !== index)
      .map((s, i) => ({ ...s, slideNumber: i + 1 }));
    setOutline({ ...outline, slides: filtered });
  };

  const canAdvance = () => {
    if (step === 1) return topic.trim().length >= 3;
    if (step === 3) return slideCount >= 3 && slideCount <= 30;
    return true;
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground font-ui">
      <AmbientBackdrop intensity="subtle" />
      {/* Top Wizard Header */}
      <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6">
        <div className="glass-surface-elevated mx-auto flex h-14 max-w-6xl items-center justify-between rounded-2xl px-4 sm:px-5">
          <div className="flex items-center gap-3.5">
            <BrandLogo href="/dashboard" />
            <span className="hidden rounded border border-border bg-surface-muted px-2 py-0.5 font-mono text-[11px] text-muted sm:inline">
              Creation Wizard
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard">Back to Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* Stepper Bar */}
        <nav aria-label="Wizard steps" className="glass-surface-subtle mb-8 overflow-x-auto rounded-2xl p-2.5">
          <ol className="flex min-w-[680px] items-center justify-between gap-2">
            {STEPS.map((s) => {
              const completed = step > s.num;
              const active = step === s.num;
              return (
                <li key={s.num} className="flex flex-1 items-center gap-2">
                  <button
                    type="button"
                    disabled={s.num === 7 && !outline && !isResearching}
                    onClick={() => {
                      if (s.num < 7 || outline) setStep(s.num);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:cursor-default disabled:opacity-50",
                      active
                        ? "bg-primary/10 text-primary"
                        : completed
                        ? "text-foreground hover:bg-surface-muted"
                        : "text-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                        active
                          ? "bg-primary text-primary-foreground"
                          : completed
                          ? "bg-secondary text-secondary-foreground"
                          : "border border-border bg-surface text-muted"
                      )}
                    >
                      {completed ? <Check className="h-3.5 w-3.5" /> : s.num}
                    </span>
                    <span className="whitespace-nowrap">{s.title}</span>
                  </button>
                  {s.num < STEPS.length && <div className="h-px flex-1 bg-border" />}
                </li>
              );
            })}
          </ol>
        </nav>

        {/* STEP 1: ENTER TOPIC */}
        {step === 1 && (
          <div className="glass-surface rounded-[22px] p-6 space-y-5">
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">Step 1: Enter Your Topic</h1>
              <p className="mt-1 text-sm text-muted">
                Provide your topic, optional context, reference URL, or upload a source PDF/DOCX.
              </p>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Presentation Topic *
              </label>
              <Input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Example: Explain the applications of Deep Learning in healthcare."
                className="h-11 text-base"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Detailed Description (Optional)
              </label>
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                placeholder="Describe key angles, regions, timeframes, or specific questions the deck should answer..."
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Additional Instructions (Optional)
                </label>
                <Input
                  value={additionalInstructions}
                  onChange={(e) => setAdditionalInstructions(e.target.value)}
                  placeholder="e.g., Focus on 2023–2025 clinical trial data"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Reference URL (Optional)
                </label>
                <Input
                  type="url"
                  value={referenceUrl}
                  onChange={(e) => setReferenceUrl(e.target.value)}
                  placeholder="https://www.who.int/..."
                />
              </div>
            </div>

            <div className="rounded-xl border border-dashed border-border bg-surface-muted/40 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    Upload PDF, DOCX, TXT, or Markdown (Optional)
                  </p>
                  <p className="text-xs text-muted">
                    {uploadedDocName
                      ? `Attached: ${uploadedDocName} (${uploadedDocText?.length.toLocaleString()} chars extracted)`
                      : "Ground your deck in internal briefs, research papers, or reports up to 8 MB."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".pdf,.docx,.txt,.md"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  {uploadedDocName && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setUploadedDocName(undefined);
                        setUploadedDocText(undefined);
                      }}
                    >
                      Remove
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={uploadingDoc}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    {uploadingDoc ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <FileUp className="h-4 w-4" />
                    )}
                    <span>{uploadedDocName ? "Replace File" : "Choose File"}</span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: SELECT PRESENTATION TYPE */}
        {step === 2 && (
          <div className="glass-surface rounded-[22px] p-6">
            <h1 className="font-display text-xl font-bold text-foreground">Step 2: Select Presentation Type</h1>
            <p className="mt-1 text-sm text-muted">
              Tailors narrative structure, visual pacing, and source selection criteria.
            </p>
            <div className="mt-6 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {PRESENTATION_TYPES.map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setPresentationType(pt.id)}
                  className={cn(
                    "flex flex-col rounded-2xl border p-4 text-left transition-all cursor-pointer",
                    presentationType === pt.id
                      ? "glass-surface-elevated glass-selected"
                      : "glass-surface-subtle hover:border-primary/40"
                  )}
                >
                  <span className="text-sm font-semibold text-foreground">{pt.id}</span>
                  <span className="mt-1.5 text-xs leading-relaxed text-muted">{pt.desc}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3: SELECT SLIDE COUNT */}
        {step === 3 && (
          <div className="glass-surface rounded-[22px] p-6 space-y-6">
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">Step 3: Select Slide Count</h1>
              <p className="mt-1 text-sm text-muted">
                The outline and generation engine will strictly enforce your chosen slide count.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {SLIDE_COUNTS.map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => {
                    setCustomCountMode(false);
                    setSlideCount(cnt);
                  }}
                  className={cn(
                    "rounded-2xl border p-4 text-center transition-all cursor-pointer",
                    !customCountMode && slideCount === cnt
                      ? "glass-surface-elevated glass-selected"
                      : "glass-surface-subtle hover:border-primary/40"
                  )}
                >
                  <div className="text-2xl font-bold text-foreground">{cnt}</div>
                  <div className="text-xs text-muted">slides</div>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setCustomCountMode(true)}
                className={cn(
                  "rounded-2xl border p-4 text-center transition-all cursor-pointer",
                  customCountMode
                    ? "glass-surface-elevated glass-selected"
                    : "glass-surface-subtle hover:border-primary/40"
                )}
              >
                <div className="text-lg font-semibold text-foreground">Custom</div>
                <div className="text-xs text-muted">3–30 slides</div>
              </button>
            </div>

            {customCountMode && (
              <div className="max-w-xs">
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Custom Slide Count (3–30)
                </label>
                <Input
                  type="number"
                  min={3}
                  max={30}
                  value={slideCount}
                  onChange={(e) => setSlideCount(Math.max(3, Math.min(30, Number(e.target.value) || 3)))}
                />
              </div>
            )}
          </div>
        )}

        {/* STEP 4: SELECT DESIGN */}
        {step === 4 && (
          <div className="glass-surface rounded-[22px] p-6">
            <h1 className="font-display text-xl font-bold text-foreground">Step 4: Select Presentation Design</h1>
            <p className="mt-1 text-sm text-muted">
              Choose one of 10 structured design systems. You can customize colors and fonts next.
            </p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {SLIDE_TEMPLATES.map((tpl) => {
                const selected = templateId === tpl.id;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => selectTemplate(tpl.id)}
                    className={cn(
                      "flex flex-col overflow-hidden rounded-2xl border text-left transition-all cursor-pointer",
                      selected
                        ? "glass-surface-elevated glass-selected"
                        : "glass-surface-subtle hover:border-primary/40"
                    )}
                  >
                    <div className="w-full border-b border-border">
                      <SlideCanvas
                        templateId={tpl.id}
                        totalSlides={slideCount}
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
                        <span className="text-sm font-semibold text-foreground">{tpl.name}</span>
                        {selected && <Badge variant="default">Selected</Badge>}
                      </div>
                      <p className="mt-1 flex-1 text-xs text-muted">{tpl.description}</p>
                      <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                        <div className="flex items-center gap-1">
                          {[tpl.colors.background, tpl.colors.primary, tpl.colors.secondary].map(
                            (c, i) => (
                              <span
                                key={i}
                                className="h-3.5 w-3.5 rounded-full border border-border"
                                style={{ backgroundColor: c }}
                              />
                            )
                          )}
                        </div>
                        <span className="text-[11px] text-muted">{tpl.typography.fontLabel}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 5: ADDITIONAL CUSTOMIZATION */}
        {step === 5 && (
          <div className="glass-surface rounded-[22px] p-6 space-y-6">
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">Step 5: Additional Customization</h1>
              <p className="mt-1 text-sm text-muted">
                Fine-tune palette, typography, audience tone, data visualization, and citations.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Primary Colour
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-border bg-surface p-1"
                  />
                  <Input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Secondary Colour
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                    className="h-9 w-12 cursor-pointer rounded border border-border bg-surface p-1"
                  />
                  <Input
                    value={secondaryColor}
                    onChange={(e) => setSecondaryColor(e.target.value)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">Font</label>
                <Select value={fontFamily} onValueChange={setFontFamily}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Inter", "Plus Jakarta Sans", "Georgia", "Arial", "Calibri"].map((f) => (
                      <SelectItem key={f} value={f}>
                        {f}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Presentation Language
                </label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {LANGUAGES.map((l) => (
                      <SelectItem key={l} value={l}>
                        {l}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Audience Level
                </label>
                <Select
                  value={audienceLevel}
                  onValueChange={(v) => setAudienceLevel(v as AudienceLevel)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Executive", "Technical", "Academic", "General", "Student"].map((a) => (
                      <SelectItem key={a} value={a}>
                        {a}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Content Density
                </label>
                <Select
                  value={contentDensity}
                  onValueChange={(v) => setContentDensity(v as ContentDensity)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="concise">Concise (Minimalist)</SelectItem>
                    <SelectItem value="balanced">Balanced (Recommended)</SelectItem>
                    <SelectItem value="detailed">Detailed (Information-Rich)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Image Usage
                </label>
                <Select value={imageUsage} onValueChange={(v) => setImageUsage(v as ImageUsage)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None (Text &amp; Charts only)</SelectItem>
                    <SelectItem value="minimal">Minimal</SelectItem>
                    <SelectItem value="balanced">Balanced</SelectItem>
                    <SelectItem value="visual">Visual-Heavy</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Chart Usage
                </label>
                <Select value={chartUsage} onValueChange={(v) => setChartUsage(v as ChartUsage)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    <SelectItem value="auto">Auto (When verified data exists)</SelectItem>
                    <SelectItem value="data-heavy">Data-Heavy (Maximize charts)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-foreground">
                  Citation Style
                </label>
                <Select
                  value={citationStyle}
                  onValueChange={(v) => setCitationStyle(v as CitationStyle)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["APA", "MLA", "IEEE", "Chicago", "Inline"].map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 border-t border-border pt-5 sm:grid-cols-2">
              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Include References Slide</p>
                  <p className="text-xs text-muted">
                    Appends formatted bibliography with clickable source URLs.
                  </p>
                </div>
                <Switch
                  checked={includeReferencesSlide}
                  onCheckedChange={setIncludeReferencesSlide}
                />
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border p-4">
                <div>
                  <p className="text-sm font-medium text-foreground">Include Speaker Notes</p>
                  <p className="text-xs text-muted">
                    Generates presenter notes for every slide (included in .pptx).
                  </p>
                </div>
                <Switch
                  checked={includeSpeakerNotes}
                  onCheckedChange={setIncludeSpeakerNotes}
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 6: RESEARCH DEPTH */}
        {step === 6 && (
          <div className="glass-surface rounded-[22px] p-6 space-y-6">
            <div>
              <h1 className="font-display text-xl font-bold text-foreground">Step 6: Choose Research Depth</h1>
              <p className="mt-1 text-sm text-muted">
                Determines how many web queries, page extractions, and cross-checks run before generating your outline.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  id: "quick" as ResearchDepth,
                  name: "Quick Research",
                  badge: "~6 Sources · Fast",
                  desc: "Basic research using targeted search queries for rapid concept briefings and internal overviews.",
                },
                {
                  id: "standard" as ResearchDepth,
                  name: "Standard Research",
                  badge: "~10 Sources · Recommended",
                  desc: "Multiple authoritative sources, full-page extractions, verified statistics, and detailed explanations.",
                },
                {
                  id: "deep" as ResearchDepth,
                  name: "Deep Research",
                  badge: "~15 Sources · Exhaustive",
                  desc: "Comprehensive multi-angle search, cross-checked numerical claims, datasets, and complete institutional citations.",
                },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setResearchDepth(opt.id)}
                  className={cn(
                    "flex flex-col rounded-2xl border p-5 text-left transition-all cursor-pointer",
                    researchDepth === opt.id
                      ? "glass-surface-elevated glass-selected"
                      : "glass-surface-subtle hover:border-primary/40"
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Globe2 className="h-5 w-5 text-secondary" />
                    <Badge variant={researchDepth === opt.id ? "default" : "neutral"}>
                      {opt.badge}
                    </Badge>
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-foreground">{opt.name}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{opt.desc}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* STEP 7: GENERATE & EDIT OUTLINE */}
        {step === 7 && (
          <div className="space-y-6">
            {isGeneratingDeck && (
              <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/95 p-4 backdrop-blur-md">
                <ResearchProgressPanel
                  events={progressEvents}
                  error={pipelineError}
                  fullScreen
                  topic={outline?.title || topic}
                />
              </div>
            )}

            {(isResearching || (!outline && !isGeneratingDeck) || pipelineError) && (
              <ResearchProgressPanel
                events={progressEvents}
                error={pipelineError}
                topic={topic}
              />
            )}

            {topicAnalysis && outline && !isGeneratingDeck && (
              <div className="glass-surface rounded-[20px] p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Badge variant="default">Stage 1 · Topic Analysis</Badge>
                    <p className="mt-1.5 text-sm font-semibold text-foreground">
                      {topicAnalysis.presentationPurpose}
                    </p>
                  </div>
                  <Badge variant="teal">
                    Complexity: {topicAnalysis.complexity} · {topicAnalysis.intendedAudience}
                  </Badge>
                </div>
                {topicAnalysis.learningObjectives?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {topicAnalysis.learningObjectives.slice(0, 4).map((obj, i) => (
                      <span
                        key={i}
                        className="rounded-lg border border-border bg-surface-muted px-2.5 py-1 text-xs text-muted"
                      >
                        {obj}
                      </span>
                    ))}
                  </div>
                )}
                {outline.conflictingFindings && outline.conflictingFindings.length > 0 && (
                  <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
                    <strong>Conflicting Findings Flagged:</strong>{" "}
                    {outline.conflictingFindings.join(" · ")}
                  </div>
                )}
              </div>
            )}

            {pipelineError && !isResearching && (
              <div className="flex items-center gap-3">
                <Button onClick={startResearchAndOutline}>Retry Research</Button>
                <Button variant="outline" onClick={() => setStep(6)}>
                  Back to Settings
                </Button>
              </div>
            )}

            {outline && !isGeneratingDeck && (
              <div className="space-y-6">
                <div className="glass-surface-elevated rounded-[22px] p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 space-y-2">
                      <Badge variant="teal">Outline Ready · Edit Before Generating</Badge>
                      <Input
                        value={outline.title}
                        onChange={(e) => setOutline({ ...outline, title: e.target.value })}
                        className="h-11 text-lg font-bold"
                      />
                      <Input
                        value={outline.subtitle}
                        onChange={(e) => setOutline({ ...outline, subtitle: e.target.value })}
                        placeholder="Presentation subtitle"
                        className="text-sm text-muted"
                      />
                    </div>
                    <Button
                      size="lg"
                      onClick={handleApproveAndGenerate}
                      disabled={isGeneratingDeck}
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Approve &amp; Generate Slides</span>
                    </Button>
                  </div>

                  {outline.keyStatistics.length > 0 && (
                    <div className="border-t border-border pt-4">
                      <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted">
                        Verified Statistics Extracted
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                        {outline.keyStatistics.slice(0, 4).map((st, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg border border-border bg-surface-muted/60 p-3"
                          >
                            <p className="text-base font-bold text-primary">{st.value}</p>
                            <p className="text-xs font-medium text-foreground">{st.label}</p>
                            {st.sourceKey && (
                              <span className="mt-1 inline-block font-mono text-[10px] text-secondary">
                                Source [{st.sourceKey}]{st.isEstimate ? " · Estimate" : ""}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Editable Slide Outline Cards */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="space-y-3 lg:col-span-8">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-semibold text-foreground">
                        Slide Outline ({outline.slides.length} slides)
                      </h2>
                      <Button variant="outline" size="sm" onClick={addOutlineSlide}>
                        <Plus className="h-3.5 w-3.5" /> Add Slide
                      </Button>
                    </div>

                    {outline.slides.map((s, idx) => (
                      <div
                        key={idx}
                        className="glass-surface rounded-[18px] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded bg-primary/10 font-mono text-xs font-semibold text-primary">
                            {s.slideNumber}
                          </span>
                          <Input
                            value={s.title}
                            onChange={(e) => updateOutlineSlide(idx, { title: e.target.value })}
                            className="flex-1 font-semibold"
                          />
                          <div className="w-44">
                            <Select
                              value={s.layoutType}
                              onValueChange={(v) =>
                                updateOutlineSlide(idx, { layoutType: v as SlideLayoutType })
                              }
                            >
                              <SelectTrigger className="h-9 text-xs">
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
                          </div>
                          {outline.slides.length > 3 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-muted hover:text-destructive"
                              onClick={() => removeOutlineSlide(idx)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>

                        <Textarea
                          value={s.keyPoints.join("\n")}
                          onChange={(e) =>
                            updateOutlineSlide(idx, {
                              keyPoints: e.target.value.split("\n"),
                            })
                          }
                          rows={2}
                          className="text-xs"
                          placeholder="One talking point per line..."
                        />

                        {s.sourceKeys.length > 0 && (
                          <div className="flex items-center gap-1.5 text-[11px] text-muted">
                            <span>Citations:</span>
                            {s.sourceKeys.map((k) => (
                              <Badge key={k} variant="neutral">
                                {k}
                              </Badge>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Verified Research Sources Sidebar */}
                  <div className="space-y-3 lg:col-span-4">
                    <h2 className="text-base font-semibold text-foreground">
                      Verified Sources ({sources.length})
                    </h2>
                    {sources.length === 0 ? (
                      <div className="rounded-xl border border-border bg-surface p-4 text-xs text-muted">
                        No external web sources attached.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {sources.map((src) => (
                          <div
                            key={src.sourceKey}
                            className="glass-surface rounded-[16px] p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <Badge variant="default">[{src.sourceKey}]</Badge>
                              <Badge variant="teal">{authorityTierLabel(src.authorityTier)}</Badge>
                            </div>
                            <a
                              href={src.sourceUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-2 flex items-start gap-1 text-xs font-semibold text-foreground hover:text-primary"
                            >
                              <span className="line-clamp-2">{src.sourceTitle}</span>
                              <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />
                            </a>
                            <p className="mt-1 text-[11px] text-muted">
                              {src.publisher}
                              {src.publicationDate ? ` · ${src.publicationDate}` : ""}
                            </p>
                            <p className="mt-1.5 line-clamp-3 text-[11px] leading-relaxed text-muted">
                              {src.relevantInformation}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Wizard Footer Navigation */}
        {step < 7 && (
          <div className="mt-6 flex items-center justify-between">
            <Button
              type="button"
              variant="outline"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>

            {step < 6 ? (
              <Button
                type="button"
                disabled={!canAdvance()}
                onClick={() => setStep((s) => Math.min(6, s + 1))}
              >
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={startResearchAndOutline}>
                <Globe2 className="h-4 w-4" />
                <span>Start Research &amp; Generate Outline</span>
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default function CreatePresentationPage() {
  return (
    <React.Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <CreateWizardInner />
    </React.Suspense>
  );
}
