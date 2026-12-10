import type {
  AIModelEntry,
  AIProviderExecutionRecord,
  AIProviderName,
  AITaskType,
} from "@/types/presentation";
import { AppError } from "@/lib/security/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import { GeminiAIProvider } from "./gemini";
import { GroqAIProvider } from "./providers/groq";
import { OpenRouterAIProvider } from "./providers/openrouter";
import { OllamaAIProvider } from "./providers/ollama";
import {
  isRateLimitError,
  type AIProvider,
  type GenerateJSONOptions,
  type GenerateTextOptions,
  type RoutedAIResult,
} from "./provider";
import {
  getModelRegistry,
  getProvidersConfig,
  type ProviderConfigRecord,
} from "./registry";

const TASK_CAPABILITY_REQUIREMENTS: Record<AITaskType, string[]> = {
  research_planning: ["reasoning", "json_structured"],
  content_generation: ["writing", "json_structured"],
  content_verification: ["verification", "reasoning"],
  diagram_planning: ["json_structured", "reasoning"],
  quality_review: ["reasoning", "verification"],
  fast_rewriting: ["fast_inference"],
  visual_planning: ["json_structured"],
};

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildProviderInstance(
  providerConfig: ProviderConfigRecord,
  modelId: string
): AIProvider {
  switch (providerConfig.provider) {
    case "gemini":
      return new GeminiAIProvider(modelId, "", providerConfig.apiKey);
    case "groq":
      return new GroqAIProvider(modelId, providerConfig.apiKey);
    case "openrouter":
      return new OpenRouterAIProvider(modelId, providerConfig.apiKey);
    case "ollama":
      return new OllamaAIProvider(modelId, providerConfig.baseUrl);
  }
}

function isProviderCallable(cfg: ProviderConfigRecord): boolean {
  if (!cfg.enabled) return false;
  if (cfg.provider === "ollama") return true;
  return cfg.hasApiKey && Boolean(cfg.apiKey);
}

/**
 * Selects ordered candidate models for a given AI task.
 * - Primary model(s) configured for this task come first.
 * - Next, enabled models whose capabilities or taskRoles match, sorted by fallbackPriority.
 * - For `content_verification`, if `avoidModelKey` (e.g. generator model) is provided and
 *   another compatible model exists, it prefers the separate model first.
 */
export function selectCandidateModels(params: {
  task: AITaskType;
  models: AIModelEntry[];
  providers: ProviderConfigRecord[];
  requireJson?: boolean;
  avoidModelKey?: string;
}): AIModelEntry[] {
  const providerMap = new Map(params.providers.map((p) => [p.provider, p]));
  const reqCaps = TASK_CAPABILITY_REQUIREMENTS[params.task] || [];

  const eligible = params.models.filter((m) => {
    if (!m.enabled) return false;
    if (m.availabilityStatus === "unavailable") return false;
    const prov = providerMap.get(m.provider);
    if (!prov || !isProviderCallable(prov)) return false;
    if (params.requireJson && !m.supportedOutputFormats.includes("json")) return false;
    return true;
  });

  const scored = eligible.map((m) => {
    let score = 0;
    if (m.isPrimaryFor.includes(params.task)) score += 1000;
    if (m.taskRoles.includes(params.task)) score += 300;
    const matchedCaps = reqCaps.filter((c) => m.capabilities.includes(c as never)).length;
    score += matchedCaps * 100;
    if (m.availabilityStatus === "available") score += 40;
    if (m.availabilityStatus === "rate_limited") score -= 500;
    if (params.avoidModelKey && `${m.provider}:${m.modelId}` === params.avoidModelKey) {
      score -= 400; // Prefer a separate verification model when available
    }
    score -= m.fallbackPriority;
    return { model: m, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.model);
}

async function logAIUsage(record: {
  userId?: string;
  presentationId?: string;
  taskType: AITaskType;
  provider: AIProviderName;
  modelId: string;
  wasFallback: boolean;
  fallbackReason?: string;
  status: "success" | "rate_limited" | "error";
  latencyMs: number;
  errorMessage?: string;
}) {
  const admin = createAdminClient();
  if (!admin) return;
  try {
    await admin.from("ai_usage_logs").insert({
      user_id: record.userId || null,
      presentation_id: record.presentationId || null,
      task_type: record.taskType,
      provider: record.provider,
      model_id: record.modelId,
      was_fallback: record.wasFallback,
      fallback_reason: record.fallbackReason || null,
      status: record.status,
      latency_ms: record.latencyMs,
      error_message: record.errorMessage?.slice(0, 500) || null,
    });
  } catch {
    // Non-fatal logging
  }
}

export interface RouterContext {
  userId?: string;
  presentationId?: string;
  avoidModelKey?: string;
  executionLog?: AIProviderExecutionRecord[];
  onFallback?: (notice: string) => void;
}

export class CentralAIRouter {
  async generateJSON<T>(
    task: AITaskType,
    options: GenerateJSONOptions,
    ctx: RouterContext = {}
  ): Promise<RoutedAIResult<T>> {
    return this.executeWithFallback<T>(task, true, (provider, modelId) =>
      provider.generateJSON<T>({ ...options, model: modelId }),
      ctx
    );
  }

  async generateText(
    task: AITaskType,
    options: GenerateTextOptions,
    ctx: RouterContext = {}
  ): Promise<RoutedAIResult<string>> {
    return this.executeWithFallback<string>(task, false, (provider, modelId) =>
      provider.generateText({ ...options, model: modelId }),
      ctx
    );
  }

  private async executeWithFallback<T>(
    task: AITaskType,
    requireJson: boolean,
    invoker: (provider: AIProvider, modelId: string) => Promise<T>,
    ctx: RouterContext
  ): Promise<RoutedAIResult<T>> {
    const [providers, models] = await Promise.all([
      getProvidersConfig({ includeSecrets: true }),
      getModelRegistry(),
    ]);

    const candidates = selectCandidateModels({
      task,
      models,
      providers,
      requireJson,
      avoidModelKey: ctx.avoidModelKey,
    });

    if (candidates.length === 0) {
      throw new AppError(
        "No AI providers are currently configured and enabled. Configure Gemini, Groq, OpenRouter, or Ollama in .env.local or Admin AI Settings.",
        503,
        "NO_AI_PROVIDER_AVAILABLE"
      );
    }

    const providerMap = new Map(providers.map((p) => [p.provider, p]));
    const errors: string[] = [];
    let firstFailureReason: string | undefined;

    for (let i = 0; i < candidates.length; i++) {
      const candidate = candidates[i];
      const cfg = providerMap.get(candidate.provider);
      if (!cfg) continue;

      const provider = buildProviderInstance(cfg, candidate.modelId);
      const isFallback = i > 0;

      // Exponential backoff on fallback attempts
      if (isFallback) {
        const delayMs = Math.min(2400, 350 * Math.pow(2, i - 1));
        await sleep(delayMs);
      }

      const start = Date.now();
      try {
        const data = await invoker(provider, candidate.modelId);
        const latencyMs = Date.now() - start;

        await logAIUsage({
          userId: ctx.userId,
          presentationId: ctx.presentationId,
          taskType: task,
          provider: candidate.provider,
          modelId: candidate.modelId,
          wasFallback: isFallback,
          fallbackReason: firstFailureReason,
          status: "success",
          latencyMs,
        });

        const record: AIProviderExecutionRecord = {
          task,
          provider: candidate.provider,
          modelId: candidate.modelId,
          wasFallback: isFallback,
          fallbackReason: firstFailureReason,
          latencyMs,
        };
        ctx.executionLog?.push(record);

        if (isFallback && ctx.onFallback) {
          ctx.onFallback(
            `Switched ${task} to ${candidate.provider}/${candidate.modelId} (${firstFailureReason || "primary unavailable"})`
          );
        }

        return {
          data,
          task,
          provider: candidate.provider,
          modelId: candidate.modelId,
          wasFallback: isFallback,
          fallbackReason: firstFailureReason,
          latencyMs,
        };
      } catch (error) {
        const latencyMs = Date.now() - start;
        const rateLimited = isRateLimitError(error);
        const message = error instanceof Error ? error.message : String(error);

        if (!firstFailureReason) {
          firstFailureReason = rateLimited
            ? `${candidate.provider}/${candidate.modelId} hit quota/rate limit`
            : `${candidate.provider}/${candidate.modelId} error: ${message.slice(0, 120)}`;
        }
        errors.push(`${candidate.provider}/${candidate.modelId}: ${message}`);

        await logAIUsage({
          userId: ctx.userId,
          presentationId: ctx.presentationId,
          taskType: task,
          provider: candidate.provider,
          modelId: candidate.modelId,
          wasFallback: isFallback,
          fallbackReason: firstFailureReason,
          status: rateLimited ? "rate_limited" : "error",
          latencyMs,
          errorMessage: message,
        });
      }
    }

    throw new AppError(
      `All configured AI providers failed for task "${task}". Details: ${errors.join(" | ")}`,
      503,
      "ALL_AI_PROVIDERS_FAILED"
    );
  }
}

export const aiRouter = new CentralAIRouter();
