import type { AuthorityTier } from "@/types/presentation";

const GOVERNMENT_DOMAINS = [
  ".gov",
  ".gov.uk",
  ".gov.au",
  ".gov.ca",
  ".gov.in",
  ".europa.eu",
  "who.int",
  "un.org",
  "worldbank.org",
  "imf.org",
  "oecd.org",
  "unesco.org",
  "cdc.gov",
  "nih.gov",
  "nasa.gov",
  "nist.gov",
];

const ACADEMIC_DOMAINS = [
  ".edu",
  ".ac.uk",
  ".ac.jp",
  ".edu.au",
  "mit.edu",
  "stanford.edu",
  "harvard.edu",
  "ox.ac.uk",
  "cam.ac.uk",
];

const JOURNAL_DOMAINS = [
  "arxiv.org",
  "pubmed.ncbi.nlm.nih.gov",
  "ncbi.nlm.nih.gov",
  "nature.com",
  "science.org",
  "sciencedirect.com",
  "springer.com",
  "thelancet.com",
  "nejm.org",
  "jamanetwork.com",
  "bmj.com",
  "plos.org",
  "ieee.org",
  "acm.org",
  "cell.com",
  "pnas.org",
  "wiley.com",
  "tandfonline.com",
];

const OFFICIAL_REPORT_DOMAINS = [
  "pewresearch.org",
  "brookings.edu",
  "rand.org",
  "mckinsey.com",
  "bcg.com",
  "deloitte.com",
  "weforum.org",
  "iea.org",
  "ipcc.ch",
  "gartner.com",
  "statista.com",
];

const REPUTABLE_NEWS_DOMAINS = [
  "reuters.com",
  "apnews.com",
  "bbc.com",
  "bbc.co.uk",
  "ft.com",
  "economist.com",
  "nytimes.com",
  "wsj.com",
  "bloomberg.com",
  "theguardian.com",
  "npr.org",
  "technologyreview.com",
];

export function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function inferPublisherName(url: string, title?: string): string {
  const host = extractHostname(url);
  if (!host) return title || "Web Source";
  const parts = host.split(".");
  if (parts.length >= 2) {
    const core = parts[parts.length - 2];
    if (core === "gov" || core === "edu" || core === "ac") {
      return parts[0].toUpperCase();
    }
    return core.charAt(0).toUpperCase() + core.slice(1);
  }
  return host;
}

export function classifySourceAuthority(url: string): {
  tier: AuthorityTier;
  baseScore: number;
} {
  const host = extractHostname(url);
  if (!host) return { tier: "web", baseScore: 0.45 };

  if (GOVERNMENT_DOMAINS.some((d) => host.endsWith(d) || host.includes(d))) {
    return { tier: "government", baseScore: 0.96 };
  }
  if (JOURNAL_DOMAINS.some((d) => host.endsWith(d) || host.includes(d))) {
    return { tier: "journal", baseScore: 0.94 };
  }
  if (ACADEMIC_DOMAINS.some((d) => host.endsWith(d) || host.includes(d))) {
    return { tier: "academic", baseScore: 0.91 };
  }
  if (OFFICIAL_REPORT_DOMAINS.some((d) => host.endsWith(d) || host.includes(d))) {
    return { tier: "official_report", baseScore: 0.85 };
  }
  if (REPUTABLE_NEWS_DOMAINS.some((d) => host.endsWith(d) || host.includes(d))) {
    return { tier: "reputable_news", baseScore: 0.78 };
  }
  return { tier: "web", baseScore: 0.58 };
}

export function extractDateHint(text: string, url: string): string | null {
  const urlDateMatch = url.match(/\/(20[12]\d)\/(0[1-9]|1[0-2])(?:\/(0[1-9]|[12]\d|3[01]))?/);
  if (urlDateMatch) {
    return urlDateMatch[3]
      ? `${urlDateMatch[1]}-${urlDateMatch[2]}-${urlDateMatch[3]}`
      : `${urlDateMatch[1]}-${urlDateMatch[2]}`;
  }

  const isoMatch = text.match(/\b(20[12]\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))\b/);
  if (isoMatch) return isoMatch[1];

  const monthMatch = text.match(
    /\b((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+20[12]\d)\b/i
  );
  if (monthMatch) return monthMatch[1];

  const yearMatch = text.match(/\b(202[0-6]|201[89])\b/);
  if (yearMatch) return yearMatch[1];

  return null;
}

export function isLowQualityDomain(url: string): boolean {
  const host = extractHostname(url);
  const blocked = ["pinterest.", "quora.com", "reddit.com", "tiktok.com", "instagram.com", "facebook.com"];
  return blocked.some((b) => host.includes(b));
}
