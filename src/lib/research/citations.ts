import type { CitationStyle, ResearchSource } from "@/types/presentation";

export function formatSourceCitation(source: ResearchSource, style: CitationStyle): string {
  const pub = source.publisher || "Web Source";
  const date = source.publicationDate || "n.d.";
  const accessed = source.accessDate ? source.accessDate.slice(0, 10) : new Date().toISOString().slice(0, 10);

  switch (style) {
    case "APA":
      return `${pub}. (${date}). ${source.sourceTitle}. Retrieved ${accessed}, from ${source.sourceUrl}`;
    case "MLA":
      return `"${source.sourceTitle}." ${pub}, ${date}, ${source.sourceUrl}. Accessed ${accessed}.`;
    case "IEEE":
      return `[${source.sourceKey}] ${pub}, "${source.sourceTitle}," ${date}. [Online]. Available: ${source.sourceUrl}`;
    case "Chicago":
      return `${pub}. "${source.sourceTitle}." ${date}. ${source.sourceUrl} (accessed ${accessed}).`;
    case "Inline":
    default:
      return `[${source.sourceKey}] ${source.sourceTitle} — ${pub} (${date}) · ${source.sourceUrl}`;
  }
}

export function authorityTierLabel(tier: ResearchSource["authorityTier"]): string {
  switch (tier) {
    case "government":
      return "Government";
    case "academic":
      return "Academic";
    case "journal":
      return "Peer-Reviewed";
    case "official_report":
      return "Official Report";
    case "reputable_news":
      return "News";
    default:
      return "Web";
  }
}
