import {
  extractJsonString,
  type AIProvider,
  type GenerateJSONOptions,
  type GenerateTextOptions,
} from "../provider";
import { AppError } from "@/lib/security/errors";

const DEFAULT_OLLAMA_BASE_URL = "http://127.0.0.1:11434";
const DEFAULT_OLLAMA_MODEL = "llama3.1:8b";

export class OllamaAIProvider implements AIProvider {
  public readonly name = "ollama";
  private readonly defaultModel: string;
  private readonly baseUrl: string;

  constructor(model = DEFAULT_OLLAMA_MODEL, baseUrl?: string) {
    this.defaultModel = model;
    this.baseUrl = (baseUrl || process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL).replace(
      /\/+$/,
      ""
    );
  }

  private async callChat(params: {
    model: string;
    systemInstruction: string;
    prompt: string;
    jsonMode: boolean;
  }): Promise<string> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90_000);

    try {
      const res = await fetch(`${this.baseUrl}/api/chat`, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: params.model,
          stream: false,
          ...(params.jsonMode ? { format: "json" } : {}),
          messages: [
            { role: "system", content: params.systemInstruction },
            { role: "user", content: params.prompt },
          ],
        }),
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        throw new AppError(
          `Ollama HTTP ${res.status}: ${text || "Local Ollama server error"}`,
          502,
          "AI_PROVIDER_ERROR"
        );
      }

      const data = await res.json();
      const content = data?.message?.content;
      if (!content || typeof content !== "string") {
        throw new AppError("Ollama returned an empty response.", 502, "AI_EMPTY_RESPONSE");
      }
      return content;
    } catch (error) {
      if (error instanceof AppError) throw error;
      const message = error instanceof Error ? error.message : "Ollama request failed";
      throw new AppError(`Ollama unavailable: ${message}`, 503, "OLLAMA_UNAVAILABLE");
    } finally {
      clearTimeout(timer);
    }
  }

  async generateJSON<T>(options: GenerateJSONOptions): Promise<T> {
    const model = options.model || this.defaultModel;
    const schemaHint = `\n\nReturn ONLY valid JSON conforming to:\n${JSON.stringify(options.schema)}`;
    const raw = await this.callChat({
      model,
      systemInstruction: `${options.systemInstruction}${schemaHint}`,
      prompt: options.prompt,
      jsonMode: true,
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
    });
    return raw.trim();
  }
}

export async function fetchOllamaLocalModels(baseUrl?: string): Promise<string[]> {
  const url = (baseUrl || process.env.OLLAMA_BASE_URL || DEFAULT_OLLAMA_BASE_URL).replace(
    /\/+$/,
    ""
  );
  try {
    const res = await fetch(`${url}/api/tags`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data?.models)
      ? data.models.map((m: { name: string }) => m.name).filter(Boolean)
      : [];
  } catch {
    return [];
  }
}
