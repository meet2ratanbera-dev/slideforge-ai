import { GoogleGenAI } from "@google/genai";
import {
  extractJsonString,
  isRateLimitError,
  type AIProvider,
  type GenerateJSONOptions,
  type GenerateTextOptions,
  type ThinkingLevel,
} from "./provider";
import { AppError } from "@/lib/security/errors";
import { isGeminiConfigured } from "@/lib/env";

const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
const DEFAULT_GEMINI_FALLBACK_MODEL =
  process.env.GEMINI_FALLBACK_MODEL === undefined
    ? "gemini-3.5-flash-lite"
    : process.env.GEMINI_FALLBACK_MODEL.trim();
const DEFAULT_THINKING_LEVEL: ThinkingLevel = "medium";

function buildGenerationConfig(options: {
  thinkingLevel?: ThinkingLevel;
  maxOutputTokens?: number;
}) {
  return {
    thinking_level: options.thinkingLevel ?? DEFAULT_THINKING_LEVEL,
    ...(options.maxOutputTokens !== undefined
      ? { max_output_tokens: options.maxOutputTokens }
      : {}),
  };
}

export class GeminiAIProvider implements AIProvider {
  public readonly name = "gemini";
  private client: GoogleGenAI | null = null;
  private readonly model: string;
  private readonly fallbackModel: string;
  private readonly explicitApiKey?: string;

  constructor(
    model = DEFAULT_GEMINI_MODEL,
    fallbackModel = DEFAULT_GEMINI_FALLBACK_MODEL,
    apiKey?: string
  ) {
    this.model = model;
    this.fallbackModel = fallbackModel;
    this.explicitApiKey = apiKey;
  }

  private getClient(): GoogleGenAI {
    const key = this.explicitApiKey || process.env.GEMINI_API_KEY;
    if (!key || (!this.explicitApiKey && !isGeminiConfigured())) {
      throw new AppError(
        "GEMINI_API_KEY is not configured. Add your Gemini API key to .env.local or the Admin AI configuration.",
        503,
        "MISSING_GEMINI_API_KEY"
      );
    }
    if (!this.client) {
      this.client = new GoogleGenAI({ apiKey: key });
    }
    return this.client;
  }

  private async runWithFallback<T>(
    requestedModel: string | undefined,
    operation: (client: GoogleGenAI, model: string) => Promise<T>
  ): Promise<T> {
    const client = this.getClient();
    const targetModel = requestedModel || this.model;
    try {
      return await operation(client, targetModel);
    } catch (error) {
      if (
        !requestedModel &&
        isRateLimitError(error) &&
        this.fallbackModel &&
        this.fallbackModel !== targetModel
      ) {
        return await operation(client, this.fallbackModel);
      }
      throw error;
    }
  }

  async generateJSON<T>(options: GenerateJSONOptions): Promise<T> {
    try {
      const interaction = await this.runWithFallback(options.model, (client, model) =>
        client.interactions.create({
          model,
          input: options.prompt,
          system_instruction: options.systemInstruction,
          generation_config: buildGenerationConfig(options),
          response_format: {
            type: "text",
            mime_type: "application/json",
            schema: options.schema,
          },
        })
      );

      const rawText = interaction.output_text;
      if (!rawText) {
        throw new AppError(
          "Gemini returned an empty response for structured JSON generation.",
          502,
          "AI_EMPTY_RESPONSE"
        );
      }

      const jsonText = extractJsonString(rawText);
      return JSON.parse(jsonText) as T;
    } catch (error) {
      if (error instanceof AppError) throw error;
      const message = error instanceof Error ? error.message : "Gemini API call failed";
      if (isRateLimitError(error)) {
        throw new AppError(`AI generation failed: ${message}`, 429, "AI_RATE_LIMIT");
      }
      throw new AppError(`AI generation failed: ${message}`, 502, "AI_PROVIDER_ERROR");
    }
  }

  async generateText(options: GenerateTextOptions): Promise<string> {
    try {
      const interaction = await this.runWithFallback(options.model, (client, model) =>
        client.interactions.create({
          model,
          input: options.prompt,
          system_instruction: options.systemInstruction,
          generation_config: buildGenerationConfig(options),
        })
      );

      return interaction.output_text?.trim() || "";
    } catch (error) {
      if (error instanceof AppError) throw error;
      const message = error instanceof Error ? error.message : "Gemini API call failed";
      if (isRateLimitError(error)) {
        throw new AppError(`AI text generation failed: ${message}`, 429, "AI_RATE_LIMIT");
      }
      throw new AppError(`AI text generation failed: ${message}`, 502, "AI_PROVIDER_ERROR");
    }
  }
}

export function getAIProvider(): AIProvider {
  return new GeminiAIProvider();
}
