"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Clock,
  FolderKanban,
  Gauge,
  LayoutTemplate,
  Loader2,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { BRAND } from "@/config/brand";
import { PRICING_TIERS, formatInr } from "@/config/pricing";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GlassSurface } from "@/components/ui/glass";
import { Input } from "@/components/ui/input";
import {
  PresentationCard,
  type PresentationSummary,
} from "@/components/dashboard/presentation-card";
import { SlyvoraMark } from "@/components/brand-logo";

const QUICK_START_TOPICS = [
  {
    title: "Deep Learning Applications in Clinical Radiology",
    type: "Research",
    slides: 12,
  },
  {
    title: "Enterprise SaaS Expansion & Retention Strategy",
    type: "Business",
    slides: 10,
  },
  {
    title: "Global Battery Storage & Grid Decarbonization",
    type: "Corporate",
    slides: 10,
  },
  {
    title: "CRISPR-Cas9 Gene Therapy Clinical Pipeline",
    type: "Academic",
    slides: 15,
  },
];

export default function DashboardHomePage() {
  const router = useRouter();
  const [presentations, setPresentations] = React.useState<PresentationSummary[]>([]);
  const [savedTemplatesCount, setSavedTemplatesCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [quickTopic, setQuickTopic] = React.useState("");

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const [presRes, tplRes] = await Promise.all([
        fetch("/api/presentations"),
        fetch("/api/saved-templates"),
      ]);
      if (presRes.ok) {
        const pData = await presRes.json();
        setPresentations(pData.presentations || []);
      }
      if (tplRes.ok) {
        const tData = await tplRes.json();
        setSavedTemplatesCount((tData.savedTemplates || []).length);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  const handleQuickCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const t = quickTopic.trim();
    router.push(t ? `/create?topic=${encodeURIComponent(t)}` : "/create");
  };

  const recentPresentations = presentations.slice(0, 6);
  const recentlyEditedCount = presentations.filter((p) => {
    const diff = Date.now() - new Date(p.updated_at).getTime();
    return diff < 7 * 24 * 60 * 60 * 1000;
  }).length;

  const thisMonthDecks = presentations.filter((p) => {
    const d = new Date(p.created_at);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  const freeTier = PRICING_TIERS[0];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Glass Welcome & Quick-Create Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        <GlassSurface
          variant="elevated"
          spotlight
          className="flex flex-col justify-between rounded-[22px] p-6 sm:p-8 lg:col-span-8"
        >
          <div>
            <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
              {BRAND.name} Creative Workspace
            </span>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
              Your ideas deserve{" "}
              <span className="font-editorial italic font-normal bg-gradient-to-r from-[#536DFE] to-[#8B5CF6] bg-clip-text text-transparent">
                better
              </span>{" "}
              slides.
            </h1>
            <p className="mt-2 max-w-xl text-sm text-muted">
              Launch a live-researched deck with verified sources and automated diagrams, or jump back into your studio drafts.
            </p>
          </div>

          <form onSubmit={handleQuickCreate} className="mt-6 flex flex-wrap gap-2.5">
            <Input
              value={quickTopic}
              onChange={(e) => setQuickTopic(e.target.value)}
              placeholder="Quick-start a topic (e.g., Quantum Error Correction 2026)..."
              className="h-11 flex-1 min-w-[220px]"
            />
            <Button type="submit" size="lg">
              <PlusCircle className="h-4 w-4" />
              <span>Create a Presentation</span>
            </Button>
          </form>
        </GlassSurface>

        {/* Subscription & Monthly Usage Glass Card */}
        <GlassSurface
          variant="default"
          className="flex flex-col justify-between rounded-[22px] p-6 lg:col-span-4"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-wider text-muted">
                Plan &amp; Usage
              </span>
              <Badge variant="teal">Preview Active</Badge>
            </div>
            <div className="mt-4 flex items-baseline justify-between">
              <p className="font-display text-2xl font-bold text-foreground">
                {thisMonthDecks} <span className="text-sm font-normal text-muted">decks this month</span>
              </p>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              Free tier starts at {formatInr(freeTier.monthlyPriceInr)}/mo ({freeTier.monthlyDeckLimit} decks). Student ({formatInr(99)}), Pro ({formatInr(299)}), and Premium ({formatInr(599)}) plans available.
            </p>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
            <span className="font-mono text-[11px] text-muted">INR Billing Ready</span>
            <Link
              href="/dashboard/settings#billing"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>View plans</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </GlassSurface>
      </div>

      {/* KPI Glass Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="hover:border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
              Total Presentations
            </CardTitle>
            <FolderKanban className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold text-foreground">
              {presentations.length}
            </div>
            <p className="mt-1 text-xs text-muted">Saved in your library</p>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
              Recently Edited
            </CardTitle>
            <Clock className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold text-foreground">
              {recentlyEditedCount}
            </div>
            <p className="mt-1 text-xs text-muted">Updated in the last 7 days</p>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
              Design Systems
            </CardTitle>
            <LayoutTemplate className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold text-foreground">
              {savedTemplatesCount + SLIDE_TEMPLATES.length}
            </div>
            <p className="mt-1 text-xs text-muted">
              {SLIDE_TEMPLATES.length} built-in · {savedTemplatesCount} saved
            </p>
          </CardContent>
        </Card>

        <Card className="hover:border-primary/40">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted">
              AI Research Engine
            </CardTitle>
            <Gauge className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="font-display text-2xl font-bold text-foreground">
              9-Stage
            </div>
            <p className="mt-1 text-xs text-muted">Live search, QA &amp; diagram synthesis</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Presentations */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-lg font-semibold text-foreground">
            Recent Presentations
          </h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/presentations">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <GlassSurface variant="subtle" className="flex h-48 items-center justify-center rounded-[20px]">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </GlassSurface>
        ) : recentPresentations.length === 0 ? (
          <GlassSurface variant="subtle" className="rounded-[22px] border-dashed p-12 text-center">
            <div className="mx-auto flex justify-center">
              <SlyvoraMark size={44} />
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold text-foreground">
              Your presentation library is ready
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-muted">
              Enter any topic or upload a PDF/DOCX brief. {BRAND.name} will research primary sources, compose an editable outline, and build structured slides.
            </p>
            <Button asChild className="mt-6">
              <Link href="/create">
                <Sparkles className="h-4 w-4" />
                <span>Create a Presentation</span>
              </Link>
            </Button>
          </GlassSurface>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recentPresentations.map((item) => (
              <PresentationCard key={item.id} item={item} onRefresh={loadData} />
            ))}
          </div>
        )}
      </section>

      {/* Quick-Start Topics & Featured Styles */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <h2 className="mb-3 font-display text-lg font-semibold text-foreground">
            Quick-Start Briefs
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {QUICK_START_TOPICS.map((q) => (
              <Link
                key={q.title}
                href={`/create?topic=${encodeURIComponent(q.title)}&type=${encodeURIComponent(q.type)}&slides=${q.slides}`}
                className="glass-surface group rounded-[18px] p-4 transition-all hover:-translate-y-0.5 hover:border-primary/45"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="default">{q.type}</Badge>
                  <span className="font-mono text-[11px] text-muted">{q.slides} slides</span>
                </div>
                <p className="mt-2.5 text-sm font-medium text-foreground group-hover:text-primary">
                  {q.title}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Featured Styles
            </h2>
            <Link href="/dashboard/templates" className="text-xs font-medium text-primary hover:underline">
              Browse all
            </Link>
          </div>
          <div className="space-y-2.5">
            {SLIDE_TEMPLATES.slice(0, 4).map((tpl) => (
              <Link
                key={tpl.id}
                href={`/create?template=${tpl.id}`}
                className="glass-surface flex items-center justify-between rounded-[16px] p-3.5 transition-all hover:-translate-y-0.5 hover:border-primary/45"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1">
                    <span
                      className="h-5 w-5 rounded border border-border"
                      style={{ backgroundColor: tpl.colors.background }}
                    />
                    <span
                      className="h-5 w-5 rounded"
                      style={{ backgroundColor: tpl.colors.primary }}
                    />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{tpl.name}</p>
                    <p className="text-xs text-muted">{tpl.category}</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
