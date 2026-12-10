import type { AIProviderName, AITaskType } from "@/types/presentation";

export type ThinkingLevel = "low" | "medium" | "high" | "xhigh";

export interface GenerateJSONOptions {
  systemInstruction: string;
  prompt: string;
  schema: Record<string, unknown>;
  thinkingLevel?: ThinkingLevel;
  maxOutputTokens?: number;
  model?: string;
  temperature?: number;
}

export interface GenerateTextOptions {
  systemInstruction: string;
  prompt: string;
  thinkingLevel?: ThinkingLevel;
  maxOutputTokens?: number;
  model?: string;
  temperature?: number;
}

export interface AIProviderResponse<T> {
  data: T;
  provider: AIProviderName;
  modelId: string;
  latencyMs: number;
  promptTokens?: number;
  completionTokens?: number;
}

/**
 * Modular AI provider interface allowing SlideForge AI to swap or add
 * LLM backends without altering research or presentation generation logic.
 */
export interface AIProvider {
  readonly name: string;
  generateJSON<T>(options: GenerateJSONOptions): Promise<T>;
  generateText(options: GenerateTextOptions): Promise<string>;
}

export interface RoutedAIResult<T> {
  data: T;
  task: AITaskType;
  provider: AIProviderName;
  modelId: string;
  wasFallback: boolean;
  fallbackReason?: string;
  latencyMs: number;
}

export function isRateLimitError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return typeof error === "string" && /429|rate limit|resource_exhausted|quota/i.test(error);
  }
  const status = (error as { status?: number; statusCode?: number }).status ??
    (error as { status?: number; statusCode?: number }).statusCode;
  if (status === 429) return true;
  const message = error instanceof Error ? error.message : String(error);
  return /429|rate limit|resource_exhausted|quota|too many requests/i.test(message);
}

export function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return trimmed;
  }
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch?.[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
  return trimmed;
}
