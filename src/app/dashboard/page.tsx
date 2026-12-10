"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Clock,
  FolderKanban,
  LayoutTemplate,
  Loader2,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { getGreeting } from "@/lib/utils";
import { SLIDE_TEMPLATES } from "@/lib/slides/templates";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  PresentationCard,
  type PresentationSummary,
} from "@/components/dashboard/presentation-card";

const QUICK_START_TOPICS = [
  {
    title: "Deep Learning Applications in Clinical Radiology",
    type: "Research",
    slides: 12,
  },
  {
    title: "Q4 Enterprise SaaS Expansion & Retention Strategy",
    type: "Business",
    slides: 10,
  },
  {
    title: "Global Battery Storage & Grid Decarbonization 2025",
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
  const [presentations, setPresentations] = React.useState<PresentationSummary[]>([]);
  const [savedTemplatesCount, setSavedTemplatesCount] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [greeting, setGreeting] = React.useState("Good evening!");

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
    setGreeting(getGreeting());
    loadData();
  }, [loadData]);

  const recentPresentations = presentations.slice(0, 6);
  const recentlyEditedCount = presentations.filter((p) => {
    const diff = Date.now() - new Date(p.updated_at).getTime();
    return diff < 7 * 24 * 60 * 60 * 1000;
  }).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header & Primary Action */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {greeting} What are we creating today?
          </h1>
          <p className="mt-1 text-sm text-muted">
            Launch a live-researched presentation or pick up where you left off.
          </p>
        </div>
        <Button size="lg" asChild>
          <Link href="/create">
            <PlusCircle className="h-4 w-4" />
            <span>Create a Presentation</span>
          </Link>
        </Button>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted">
              Total Presentations
            </CardTitle>
            <FolderKanban className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{presentations.length}</div>
            <p className="mt-1 text-xs text-muted">Saved in your workspace</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted">
              Recently Edited
            </CardTitle>
            <Clock className="h-4 w-4 text-secondary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">{recentlyEditedCount}</div>
            <p className="mt-1 text-xs text-muted">Updated in the last 7 days</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted">
              Saved Templates
            </CardTitle>
            <LayoutTemplate className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground">
              {savedTemplatesCount + SLIDE_TEMPLATES.length}
            </div>
            <p className="mt-1 text-xs text-muted">
              {SLIDE_TEMPLATES.length} built-in · {savedTemplatesCount} custom
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Presentations */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Recent Presentations</h2>
          <Button variant="ghost" size="sm" asChild>
            <Link href="/dashboard/presentations">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>

        {loading ? (
          <div className="flex h-44 items-center justify-center rounded-xl border border-border bg-surface">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : recentPresentations.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-surface p-10 text-center">
            <Sparkles className="mx-auto h-8 w-8 text-primary/70" />
            <h3 className="mt-3 text-base font-semibold text-foreground">
              No presentations yet
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-muted">
              Enter any topic and SlideForge AI will research authoritative sources, build an editable outline, and design your presentation.
            </p>
            <Button asChild className="mt-5">
              <Link href="/create">Create Your First Presentation</Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {recentPresentations.map((item) => (
              <PresentationCard key={item.id} item={item} onRefresh={loadData} />
            ))}
          </div>
        )}
      </section>

      {/* Quick-Start Topics & Saved Templates */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-7">
          <h2 className="mb-3 text-lg font-semibold text-foreground">Quick-Start Topics</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {QUICK_START_TOPICS.map((q) => (
              <Link
                key={q.title}
                href={`/create?topic=${encodeURIComponent(q.title)}&type=${encodeURIComponent(q.type)}&slides=${q.slides}`}
                className="group rounded-xl border border-border bg-surface p-4 shadow-soft transition-colors hover:border-primary/50"
              >
                <div className="flex items-center justify-between">
                  <Badge variant="default">{q.type}</Badge>
                  <span className="text-xs text-muted">{q.slides} slides</span>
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
            <h2 className="text-lg font-semibold text-foreground">Featured Styles</h2>
            <Link href="/dashboard/templates" className="text-xs font-medium text-primary hover:underline">
              Manage templates
            </Link>
          </div>
          <div className="space-y-2.5">
            {SLIDE_TEMPLATES.slice(0, 4).map((tpl) => (
              <Link
                key={tpl.id}
                href={`/create?template=${tpl.id}`}
                className="flex items-center justify-between rounded-xl border border-border bg-surface p-3.5 shadow-soft transition-colors hover:border-primary/50"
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
