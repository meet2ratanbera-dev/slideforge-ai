"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileCheck2,
  Layers,
  PenTool,
  SearchCheck,
  SlidersHorizontal,
} from "lucide-react";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { SAMPLE_PRESENTATIONS } from "@/components/slides/sample-decks";
import { SlideCanvas } from "@/components/slides/slide-canvas";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { cn } from "@/lib/utils";

export function LandingSections({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [selectedSampleIdx, setSelectedSampleIdx] = React.useState(0);
  const [sampleSlideIdx, setSampleSlideIdx] = React.useState(0);

  const activeSample = SAMPLE_PRESENTATIONS[selectedSampleIdx];
  const activeSlide = activeSample.slides[sampleSlideIdx] || activeSample.slides[0];

  const handleSelectSample = (idx: number) => {
    setSelectedSampleIdx(idx);
    setSampleSlideIdx(0);
  };

  return (
    <>
      {/* SECTION 1: HOW IT WORKS */}
      <section id="how-it-works" className="border-t border-border bg-surface/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="default">Workflow</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
              From topic to boardroom-ready deck in three disciplined stages
            </h2>
            <p className="mt-2.5 text-base text-muted">
              No hallucinated figures or generic bullet dumps. Every presentation passes through live verification before a single slide is designed.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: "01",
                title: "Enter Your Topic",
                desc: "Define your subject, audience level, slide count, or attach reference URLs, PDFs, and DOCX briefs.",
                icon: BookOpen,
              },
              {
                step: "02",
                title: "Research & Generate",
                desc: "SlideForge queries authoritative sources, extracts verified statistics with dates, builds an editable outline, and crafts multi-layout slides.",
                icon: SearchCheck,
              },
              {
                step: "03",
                title: "Customize & Export",
                desc: "Refine copy, charts, and themes in our 3-pane slide editor, then export native editable PowerPoint (.pptx) and vector PDF.",
                icon: Download,
              },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
                className="rounded-xl border border-border bg-surface p-6 shadow-soft"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">{item.step}</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <item.icon className="h-4 w-4" />
                  </div>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-foreground">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 2: EXPLORE PRESENTATION STYLES */}
      <section id="templates" className="border-t border-border py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <Badge variant="teal">Design System</Badge>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
                Explore Presentation Styles
              </h2>
              <p className="mt-2 text-base text-muted">
                Ten precision-crafted visual systems. Every template maps cleanly across the web editor, PowerPoint, and PDF.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/templates">
                View all 10 templates <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {SLIDE_TEMPLATES.slice(0, 8).map((tpl) => (
              <div
                key={tpl.id}
                className="group overflow-hidden rounded-xl border border-border bg-surface shadow-soft transition-all hover:border-primary/50"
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
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-foreground">{tpl.name}</h3>
                    <div className="flex items-center gap-1">
                      <span
                        className="h-3 w-3 rounded-full border border-border"
                        style={{ backgroundColor: tpl.colors.background }}
                      />
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: tpl.colors.primary }}
                      />
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: tpl.colors.secondary }}
                      />
                    </div>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-muted">{tpl.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 3: WHY SLIDEFORGE AI */}
      <section id="features" className="border-t border-border bg-surface/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <Badge variant="default">Capabilities</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
              Built for accuracy, editorial control, and real deliverables
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Research-backed content",
                desc: "Multi-query search retrieves current institutional reports, peer-reviewed papers, and government datasets before drafting.",
                icon: SearchCheck,
              },
              {
                title: "Reliable references",
                desc: "Claims and statistics are linked to verifiable URLs with publication dates—never fabricated citations.",
                icon: FileCheck2,
              },
              {
                title: "Customizable slide count",
                desc: "Choose 5, 8, 10, 12, 15, 20, or custom slide counts with strict structural pacing.",
                icon: SlidersHorizontal,
              },
              {
                title: "Visual Intelligence Engine",
                desc: "Automatically transforms dense explanations into D2 architectures, Mermaid flowcharts, Excalidraw concept maps, and custom SVG infographics.",
                icon: Layers,
              },
              {
                title: "Editable studio & Visual Library",
                desc: "Edit text inline, switch diagram engines, adjust chart series, swap templates, and reuse visuals from your deck library.",
                icon: PenTool,
              },
              {
                title: "Multiple export formats",
                desc: "Export native editable PowerPoint (.pptx), vector PDF with clickable links, PNG slide images, and outlines.",
                icon: Download,
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-xl border border-border bg-surface p-5 shadow-soft"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
                  <feat.icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">{feat.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 4: SAMPLE PRESENTATIONS */}
      <section className="border-t border-border py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <Badge variant="teal">Live Preview</Badge>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
                Sample Presentations
              </h2>
              <p className="mt-2 text-base text-muted">
                Inspect real multi-layout slides rendered with our unified design engine.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLE_PRESENTATIONS.map((sample, idx) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => handleSelectSample(idx)}
                  className={cn(
                    "rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer",
                    selectedSampleIdx === idx
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  )}
                >
                  {sample.category}: {sample.title}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-12">
            <div className="lg:col-span-9">
              <div className="overflow-hidden rounded-2xl border border-border shadow-soft">
                <SlideCanvas
                  slide={activeSlide}
                  totalSlides={activeSample.slides.length}
                  templateId={activeSample.templateId}
                  sources={activeSample.sources}
                />
              </div>
              <div className="mt-3 flex items-center justify-between">
                <p className="text-xs text-muted">
                  Slide {sampleSlideIdx + 1} of {activeSample.slides.length} · Layout:{" "}
                  <span className="font-mono text-foreground">{activeSlide.layoutType}</span>
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={sampleSlideIdx === 0}
                    onClick={() => setSampleSlideIdx((i) => Math.max(0, i - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={sampleSlideIdx >= activeSample.slides.length - 1}
                    onClick={() =>
                      setSampleSlideIdx((i) => Math.min(activeSample.slides.length - 1, i + 1))
                    }
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:col-span-3">
              <div className="rounded-xl border border-border bg-surface p-4 shadow-soft">
                <h3 className="text-sm font-semibold text-foreground">{activeSample.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {activeSample.description}
                </p>
                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Attached Sources
                  </p>
                  {activeSample.sources.map((src) => (
                    <a
                      key={src.sourceKey}
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="block rounded-lg border border-border bg-surface-muted p-2 text-xs hover:border-primary/50"
                    >
                      <span className="font-mono font-semibold text-primary">[{src.sourceKey}]</span>{" "}
                      <span className="font-medium text-foreground">{src.publisher}</span>
                      <p className="mt-0.5 truncate text-[11px] text-muted">{src.sourceTitle}</p>
                    </a>
                  ))}
                </div>
                <Button asChild className="mt-4 w-full" size="sm">
                  <Link href={isAuthenticated ? "/create" : "/auth/signup"}>
                    Create a deck like this
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: PRICING & FAQ */}
      <section id="pricing" className="border-t border-border bg-surface/60 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="text-center">
            <Badge variant="default">Pricing</Badge>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-foreground">
              Simple, transparent plans
            </h2>
            <p className="mt-2 text-base text-muted">
              Start building verified decks immediately. Scale as your research team grows.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                name: "Starter",
                price: "$0",
                period: "/month",
                desc: "For individuals exploring research-backed presentations.",
                features: [
                  "Up to 10 presentations / month",
                  "Quick & Standard web research",
                  "All 10 design templates",
                  "PPTX & PDF export",
                ],
                cta: "Get Started Free",
                highlighted: false,
              },
              {
                name: "Pro",
                price: "$24",
                period: "/month",
                desc: "For analysts, researchers, consultants, and educators.",
                features: [
                  "Unlimited presentations",
                  "Deep multi-source cross-checked research",
                  "PDF & DOCX source document upload",
                  "Full AI Slide Editor & Speaker Notes",
                  "Priority export & PNG slide bundles",
                ],
                cta: "Start Pro Trial",
                highlighted: true,
              },
              {
                name: "Team",
                price: "$59",
                period: "/seat/mo",
                desc: "For organizations requiring shared brand templates & auditability.",
                features: [
                  "Everything in Pro",
                  "Shared brand palettes & saved templates",
                  "Full research audit trail & citations",
                  "Dedicated API rate limits",
                ],
                cta: "Create Team Workspace",
                highlighted: false,
              },
            ].map((tier) => (
              <div
                key={tier.name}
                className={cn(
                  "flex flex-col rounded-xl border p-6 shadow-soft",
                  tier.highlighted
                    ? "border-primary bg-surface ring-1 ring-primary/20"
                    : "border-border bg-surface"
                )}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-semibold text-foreground">{tier.name}</h3>
                  {tier.highlighted && <Badge variant="default">Most Popular</Badge>}
                </div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-foreground">{tier.price}</span>
                  <span className="text-sm text-muted">{tier.period}</span>
                </div>
                <p className="mt-2 text-sm text-muted">{tier.desc}</p>
                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-foreground">
                      <Check className="h-4 w-4 shrink-0 text-secondary" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  asChild
                  variant={tier.highlighted ? "default" : "outline"}
                  className="mt-6 w-full"
                >
                  <Link href={isAuthenticated ? "/create" : "/auth/signup"}>{tier.cta}</Link>
                </Button>
              </div>
            ))}
          </div>

          <div className="mx-auto mt-20 max-w-3xl">
            <h2 className="text-center text-2xl font-semibold tracking-tight text-foreground">
              Frequently Asked Questions
            </h2>
            <div className="mt-6 rounded-xl border border-border bg-surface px-6 shadow-soft">
              <Accordion type="single" collapsible>
                <AccordionItem value="q1">
                  <AccordionTrigger>
                    How does SlideForge AI avoid hallucinated statistics and fake citations?
                  </AccordionTrigger>
                  <AccordionContent>
                    Every generation begins with a dedicated live search and extraction pipeline using Tavily. We rank government, academic, and peer-reviewed sources first, synthesize only verifiable claims with publication dates, and link each slide statistic back to its stored source URL. If numeric data is unavailable, SlideForge generates an explanatory slide instead of fabricating numbers.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="q2">
                  <AccordionTrigger>
                    Are exported PowerPoint (.pptx) and PDF files truly editable?
                  </AccordionTrigger>
                  <AccordionContent>
                    Yes. We never rasterize screenshots into PowerPoint or PDF. Our PPTX exporter uses PptxGenJS to build native text boxes, editable PowerPoint shapes for diagrams, speaker notes, and native editable PowerPoint charts. Our PDF exporter renders crisp vector typography, vector diagrams, charts, and clickable source hyperlinks directly from the same slide schema.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="q3">
                  <AccordionTrigger>
                    Can I upload my own research papers or internal documents?
                  </AccordionTrigger>
                  <AccordionContent>
                    Yes. You can upload PDF, DOCX, TXT, or Markdown documents (up to 8 MB) as well as reference URLs directly in the hero input or Step 1 of the creation wizard. SlideForge extracts and grounds the presentation in your material alongside live web verification.
                  </AccordionContent>
                </AccordionItem>
                <AccordionItem value="q4">
                  <AccordionTrigger>
                    Can I customize the outline before slides are created?
                  </AccordionTrigger>
                  <AccordionContent>
                    Always. Step 7 generates a transparent outline showing every slide title, layout choice, talking points, and verified statistics. You can edit titles, revise points, reorder, or add/remove slides before clicking &ldquo;Approve &amp; Generate Slides.&rdquo;
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
