import {
  extractJsonString,
  isRateLimitError,
  type AIProvider,
  type GenerateJSONOptions,
  type GenerateTextOptions,
} from "../provider";
import { AppError } from "@/lib/security/errors";
import { isGroqConfigured } from "@/lib/env";

const GROQ_API_BASE = "https://api.groq.com/openai/v1";
const DEFAULT_GROQ_MODEL = "llama-3.3-70b-versatile";

export class GroqAIProvider implements AIProvider {
  public readonly name = "groq";
  private readonly defaultModel: string;
  private readonly explicitApiKey?: string;

  constructor(model = DEFAULT_GROQ_MODEL, apiKey?: string) {
    this.defaultModel = model;
    this.explicitApiKey = apiKey;
  }

  private getApiKey(): string {
    const key = this.explicitApiKey || process.env.GROQ_API_KEY;
    if (!key || (!this.explicitApiKey && !isGroqConfigured())) {
      throw new AppError(
        "GROQ_API_KEY is not configured. Add it in .env.local or Admin AI settings.",
        503,
        "MISSING_GROQ_API_KEY"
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
    const timer = setTimeout(() => controller.abort(), 55_000);

    try {
      const res = await fetch(`${GROQ_API_BASE}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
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
        const msg = body?.error?.message || `Groq HTTP ${res.status}`;
        if (res.status === 429 || isRateLimitError(msg)) {
          throw new AppError(`Groq rate limit reached: ${msg}`, 429, "AI_RATE_LIMIT");
        }
        throw new AppError(`Groq API error: ${msg}`, res.status >= 500 ? 502 : res.status, "AI_PROVIDER_ERROR");
      }

      const content = body?.choices?.[0]?.message?.content;
      if (!content || typeof content !== "string") {
        throw new AppError("Groq returned an empty response.", 502, "AI_EMPTY_RESPONSE");
      }
      return content;
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (isRateLimitError(error)) {
        throw new AppError(`Groq rate limit reached`, 429, "AI_RATE_LIMIT");
      }
      const message = error instanceof Error ? error.message : "Groq request failed";
      throw new AppError(`Groq request failed: ${message}`, 502, "AI_PROVIDER_ERROR");
    } finally {
      clearTimeout(timer);
    }
  }

  async generateJSON<T>(options: GenerateJSONOptions): Promise<T> {
    const model = options.model || this.defaultModel;
    const schemaHint = `\n\nReturn ONLY valid JSON matching this JSON schema:\n${JSON.stringify(options.schema)}`;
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

export async function fetchGroqAvailableModels(apiKey?: string): Promise<
  { id: string; contextWindow: number }[]
> {
  const key = apiKey || process.env.GROQ_API_KEY;
  if (!key || key.includes("your-groq")) return [];
  try {
    const res = await fetch(`${GROQ_API_BASE}/models`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return [];
    const json = await res.json();
    return (json?.data || []).map((m: { id: string; context_window?: number }) => ({
      id: m.id,
      contextWindow: m.context_window || 32768,
    }));
  } catch {
    return [];
  }
}
