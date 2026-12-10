import Link from "next/link";
import { ExternalLink, Globe2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/badge";
import { authorityTierLabel } from "@/lib/research/citations";
import type { AuthorityTier } from "@/types/presentation";
import { formatDate } from "@/lib/utils";

export default async function ResearchHistoryPage() {
  const supabase = await createClient();
  let rows: {
    id: string;
    presentation_id: string;
    source_key: string;
    source_url: string;
    source_title: string;
    publisher: string;
    authority_tier: AuthorityTier;
    credibility_score: number;
    publication_date: string | null;
    access_date: string;
    relevant_information: string;
    presentations: { id: string; title: string } | null;
  }[] = [];

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data } = await supabase
        .from("research_sources")
        .select(
          `
          id,
          presentation_id,
          source_key,
          source_url,
          source_title,
          publisher,
          authority_tier,
          credibility_score,
          publication_date,
          access_date,
          relevant_information,
          presentations!inner ( id, title, user_id )
        `
        )
        .eq("presentations.user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(60);

      rows = (data as unknown as typeof rows) || [];
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Research History</h1>
        <p className="mt-1 text-sm text-muted">
          Verified sources, authority scores, publication dates, and extracted evidence across your presentations.
        </p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-surface p-12 text-center">
          <Globe2 className="mx-auto h-8 w-8 text-secondary" />
          <h2 className="mt-3 text-base font-semibold text-foreground">No research logs yet</h2>
          <p className="mt-1 text-sm text-muted">
            When you generate a presentation, all verified web sources and citations appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((src) => (
            <div
              key={src.id}
              className="rounded-xl border border-border bg-surface p-4 shadow-soft"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="default">[{src.source_key}]</Badge>
                    <Badge variant="teal">{authorityTierLabel(src.authority_tier)}</Badge>
                    <span className="text-xs font-medium text-foreground">{src.publisher}</span>
                    {src.publication_date && (
                      <span className="text-xs text-muted">· Published {src.publication_date}</span>
                    )}
                    <span className="text-xs text-muted">
                      · Credibility {Math.round(Number(src.credibility_score) * 100)}%
                    </span>
                  </div>

                  <a
                    href={src.source_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary"
                  >
                    <span>{src.source_title}</span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </a>

                  <p className="mt-1.5 text-xs leading-relaxed text-muted">
                    {src.relevant_information}
                  </p>
                </div>

                {src.presentations && (
                  <Link
                    href={`/editor/${src.presentations.id}`}
                    className="shrink-0 rounded-lg border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/50"
                  >
                    Deck: {src.presentations.title}
                  </Link>
                )}
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                <span className="truncate max-w-xl">{src.source_url}</span>
                <span>Accessed {formatDate(src.access_date)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
