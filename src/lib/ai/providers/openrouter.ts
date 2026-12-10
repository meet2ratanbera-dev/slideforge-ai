import {
  extractJsonString,
  isRateLimitError,
  type AIProvider,
  type GenerateJSONOptions,
  type GenerateTextOptions,
} from "../provider";
import { AppError } from "@/lib/security/errors";
import { isOpenRouterConfigured } from "@/lib/env";

const OPENROUTER_API_BASE = "https://openrouter.ai/api/v1";
const DEFAULT_OPENROUTER_MODEL = "meta-llama/llama-3.3-70b-instruct:free";

export class OpenRouterAIProvider implements AIProvider {
  public readonly name = "openrouter";
  private readonly defaultModel: string;
  private readonly explicitApiKey?: string;

  constructor(model = DEFAULT_OPENROUTER_MODEL, apiKey?: string) {
    this.defaultModel = model;
    this.explicitApiKey = apiKey;
  }

  private getApiKey(): string {
    const key = this.explicitApiKey || process.env.OPENROUTER_API_KEY;
    if (!key || (!this.explicitApiKey && !isOpenRouterConfigured())) {
      throw new AppError(
        "OPENROUTER_API_KEY is not configured. Add it in .env.local or Admin AI settings.",
        503,
        "MISSING_OPENROUTER_API_KEY"
      );
    }
    return key;
  }

  private async callChat(params: {
    model: string;
    systemInstruction: string;
    prompt: string;
    jsonMode: boolean;
    maxTokens?: number;
    temperature?: number;
  }): Promise<string> {
    const apiKey = this.getApiKey();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60_000);

    try {
      const res = await fetch(`${OPENROUTER_API_BASE}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
          "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
          "X-Title": "SlideForge AI",
        },
        body: JSON.stringify({
          model: params.model,
          messages: [
            { role: "system", content: params.systemInstruction },
            { role: "user", content: params.prompt },
          ],
          temperature: params.temperature ?? (params.jsonMode ? 0.2 : 0.4),
          ...(params.maxTokens ? { max_tokens: params.maxTokens } : {}),
          ...(params.jsonMode ? { response_format: { type: "json_object" } } : {}),
        }),
      });

      const body = await res.json().catch(() => null);
      if (!res.ok) {
        const msg = body?.error?.message || `OpenRouter HTTP ${res.status}`;
        if (res.status === 429 || isRateLimitError(msg)) {
          throw new AppError(`OpenRouter rate limit reached: ${msg}`, 429, "AI_RATE_LIMIT");
        }
        throw new AppError(
          `OpenRouter API error: ${msg}`,
          res.status >= 500 ? 502 : res.status,
          "AI_PROVIDER_ERROR"
        );
      }

      const content = body?.choices?.[0]?.message?.content;
      if (!content || typeof content !== "string") {
        throw new AppError("OpenRouter returned an empty response.", 502, "AI_EMPTY_RESPONSE");
      }
      return content;
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (isRateLimitError(error)) {
        throw new AppError("OpenRouter rate limit reached", 429, "AI_RATE_LIMIT");
      }
      const message = error instanceof Error ? error.message : "OpenRouter request failed";
      throw new AppError(`OpenRouter request failed: ${message}`, 502, "AI_PROVIDER_ERROR");
    } finally {
      clearTimeout(timer);
    }
  }

  async generateJSON<T>(options: GenerateJSONOptions): Promise<T> {
    const model = options.model || this.defaultModel;
    const schemaHint = `\n\nRespond ONLY with valid JSON matching this schema:\n${JSON.stringify(options.schema)}`;
    const raw = await this.callChat({
      model,
      systemInstruction: `${options.systemInstruction}${schemaHint}`,
      prompt: options.prompt,
      jsonMode: true,
      maxTokens: options.maxOutputTokens,
      temperature: options.temperature,
    });
    const jsonText = extractJsonString(raw);
    return JSON.parse(jsonText) as T;
  }

  async generateText(options: GenerateTextOptions): Promise<string> {
    const model = options.model || this.defaultModel;
    const raw = await this.callChat({
      model,
      systemInstruction: options.systemInstruction,
      prompt: options.prompt,
      jsonMode: false,
      maxTokens: options.maxOutputTokens,
      temperature: options.temperature,
    });
    return raw.trim();
  }
}

export interface OpenRouterDynamicModel {
  id: string;
  name: string;
  contextLength: number;
  isFree: boolean;
}

/**
 * Dynamically inspects OpenRouter's live model catalog so free-tier eligibility
 * is verified in real time instead of hardcoded permanently.
 */
export async function fetchOpenRouterDynamicModels(
  apiKey?: string
): Promise<OpenRouterDynamicModel[]> {
  try {
    const headers: Record<string, string> = {};
    if (apiKey && !apiKey.includes("your-openrouter")) {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    const res = await fetch(`${OPENROUTER_API_BASE}/models`, {
      headers,
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    const list = Array.isArray(json?.data) ? json.data : [];
    return list.map(
      (m: {
        id: string;
        name?: string;
        context_length?: number;
        pricing?: { prompt?: string; completion?: string };
      }) => {
        const promptCost = Number(m.pricing?.prompt ?? "1");
        const completionCost = Number(m.pricing?.completion ?? "1");
        return {
          id: m.id,
          name: m.name || m.id,
          contextLength: m.context_length || 32768,
          isFree: promptCost === 0 && completionCost === 0,
        };
      }
    );
  } catch {
    return [];
  }
}
