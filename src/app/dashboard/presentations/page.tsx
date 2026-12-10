"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutGrid, List, Loader2, PlusCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  PresentationCard,
  type PresentationSummary,
} from "@/components/dashboard/presentation-card";

const TYPES = [
  "All",
  "Academic",
  "Research",
  "Business",
  "Educational",
  "Corporate",
  "Project Presentation",
  "Marketing",
  "General",
];

export default function PresentationLibraryPage() {
  const [presentations, setPresentations] = React.useState<PresentationSummary[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("All");
  const [sortBy, setSortBy] = React.useState("updated_at");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");

  const fetchPresentations = React.useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (typeFilter !== "All") params.set("type", typeFilter);
      params.set("sort", sortBy);

      const res = await fetch(`/api/presentations?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setPresentations(data.presentations || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, sortBy]);

  React.useEffect(() => {
    const timer = setTimeout(fetchPresentations, 200);
    return () => clearTimeout(timer);
  }, [fetchPresentations]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">My Presentations</h1>
          <p className="mt-1 text-sm text-muted">
            Search, organize, edit, and export your presentation library.
          </p>
        </div>
        <Button asChild>
          <Link href="/create">
            <PlusCircle className="h-4 w-4" />
            <span>New Presentation</span>
          </Link>
        </Button>
      </div>

      {/* Filters & Controls */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-3 shadow-soft">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or topic..."
            className="pl-9"
          />
        </div>

        <div className="w-44">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              {TYPES.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="w-44">
          <Select value={sortBy} onValueChange={setSortBy}>
            <SelectTrigger>
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="updated_at">Last Modified</SelectItem>
              <SelectItem value="created_at">Date Created</SelectItem>
              <SelectItem value="title">Title (A–Z)</SelectItem>
              <SelectItem value="slide_count">Slide Count</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center rounded-lg border border-border bg-surface-muted p-0.5">
          <Button
            type="button"
            variant={viewMode === "grid" ? "secondary" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
          >
            <LayoutGrid className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant={viewMode === "list" ? "secondary" : "ghost"}
            size="icon"
            className="h-8 w-8"
            onClick={() => setViewMode("list")}
            aria-label="List view"
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="flex h-52 items-center justify-center rounded-xl border border-border bg-surface">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      ) : presentations.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <p className="text-sm font-medium text-foreground">No presentations match your filter.</p>
          <p className="mt-1 text-xs text-muted">
            Try clearing your search or create a new research-backed presentation.
          </p>
        </div>
      ) : viewMode === "grid" ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {presentations.map((p) => (
            <PresentationCard
              key={p.id}
              item={p}
              viewMode="grid"
              onRefresh={fetchPresentations}
            />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {presentations.map((p) => (
            <PresentationCard
              key={p.id}
              item={p}
              viewMode="list"
              onRefresh={fetchPresentations}
            />
          ))}
        </div>
      )}
    </div>
  );
}
