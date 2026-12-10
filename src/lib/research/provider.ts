import { tavily } from "@tavily/core";
import { AppError } from "@/lib/security/errors";
import { isTavilyConfigured } from "@/lib/env";

export interface WebSearchResultItem {
  title: string;
  url: string;
  content: string;
  score: number;
  publishedDate?: string;
}

export interface WebExtractResultItem {
  url: string;
  rawContent: string;
}

export interface ResearchProvider {
  readonly name: string;
  search(
    query: string,
    options?: {
      searchDepth?: "basic" | "advanced";
      maxResults?: number;
      includeDomains?: string[];
      excludeDomains?: string[];
    }
  ): Promise<WebSearchResultItem[]>;
  extract(urls: string[], query?: string): Promise<WebExtractResultItem[]>;
}

export class TavilyResearchProvider implements ResearchProvider {
  public readonly name = "tavily";
  private client: ReturnType<typeof tavily> | null = null;

  private getClient() {
    if (!isTavilyConfigured()) {
      throw new AppError(
        "TAVILY_API_KEY is not configured. Add your Tavily API key to .env.local to enable live internet research.",
        503,
        "MISSING_TAVILY_API_KEY"
      );
    }
    if (!this.client) {
      this.client = tavily({ apiKey: process.env.TAVILY_API_KEY! });
    }
    return this.client;
  }

  async search(
    query: string,
    options?: {
      searchDepth?: "basic" | "advanced";
      maxResults?: number;
      includeDomains?: string[];
      excludeDomains?: string[];
    }
  ): Promise<WebSearchResultItem[]> {
    const client = this.getClient();
    try {
      const response = await client.search(query.slice(0, 390), {
        searchDepth: options?.searchDepth ?? "advanced",
        maxResults: options?.maxResults ?? 6,
        includeDomains: options?.includeDomains,
        excludeDomains: options?.excludeDomains ?? [
          "pinterest.com",
          "quora.com",
          "tiktok.com",
          "instagram.com",
        ],
      });

      return (response.results || []).map((item) => ({
        title: item.title || "Untitled Source",
        url: item.url,
        content: item.content || "",
        score: typeof item.score === "number" ? item.score : 0.5,
        publishedDate: (item as unknown as { publishedDate?: string }).publishedDate,
      }));
    } catch (error) {
      if (error instanceof AppError) throw error;
      const message = error instanceof Error ? error.message : "Tavily search failed";
      throw new AppError(`Web search failed: ${message}`, 502, "RESEARCH_SEARCH_ERROR");
    }
  }

  async extract(urls: string[], query?: string): Promise<WebExtractResultItem[]> {
    if (urls.length === 0) return [];
    const client = this.getClient();
    try {
      const response = await client.extract(urls.slice(0, 10), {
        extractDepth: "advanced",
        format: "markdown",
        ...(query ? { query } : {}),
      });
      return (response.results || []).map((r) => ({
        url: r.url,
        rawContent: r.rawContent || "",
      }));
    } catch (error) {
      console.warn("[Tavily extract fallback]", error);
      return [];
    }
  }
}

export function getResearchProvider(): ResearchProvider {
  return new TavilyResearchProvider();
}
