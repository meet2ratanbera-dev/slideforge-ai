import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { AppError, toErrorResponse } from "@/lib/security/errors";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  checkIsAdminUser,
  getModelRegistry,
  getProvidersConfig,
  getSystemGovernanceSettings,
  refreshDynamicModelAvailability,
  setPrimaryModelForTask,
  updateSystemGovernanceSettings,
  upsertModelRegistryEntry,
  upsertProviderConfig,
} from "@/lib/ai/registry";
import type { AIModelEntry, AIProviderName, AITaskType } from "@/types/presentation";

const adminActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("refresh_availability"),
  }),
  z.object({
    action: z.literal("update_provider"),
    provider: z.enum(["gemini", "groq", "openrouter", "ollama"]),
    enabled: z.boolean().optional(),
    apiKey: z.string().nullable().optional(),
    baseUrl: z.string().nullable().optional(),
    priorityOrder: z.number().int().min(1).max(100).optional(),
  }),
  z.object({
    action: z.literal("upsert_model"),
    model: z.object({
      provider: z.enum(["gemini", "groq", "openrouter", "ollama"]),
      modelId: z.string().min(1),
      displayName: z.string().min(1),
      enabled: z.boolean(),
      capabilities: z.array(z.string()).default(["writing", "json_structured"]),
      contextWindow: z.number().int().min(1024).default(32768),
      supportedOutputFormats: z.array(z.enum(["text", "json", "streaming"])).default(["text", "json"]),
      rateLimitRpm: z.number().int().nullable().optional(),
      rateLimitTpm: z.number().int().nullable().optional(),
      freeTierEligible: z.boolean().default(false),
      availabilityStatus: z.enum(["available", "rate_limited", "unavailable", "unknown"]).default("unknown"),
      taskRoles: z.array(z.string()).default([]),
      isPrimaryFor: z.array(z.string()).default([]),
      fallbackPriority: z.number().int().min(1).max(999).default(50),
    }),
  }),
  z.object({
    action: z.literal("set_primary"),
    task: z.enum([
      "research_planning",
      "content_generation",
      "content_verification",
      "diagram_planning",
      "quality_review",
      "fast_rewriting",
      "visual_planning",
    ]),
    provider: z.enum(["gemini", "groq", "openrouter", "ollama"]),
    modelId: z.string().min(1),
  }),
  z.object({
    action: z.literal("update_governance"),
    settings: z.object({
      researchMaxQueries: z.number().int().min(1).max(12).optional(),
      researchMaxSources: z.number().int().min(2).max(25).optional(),
      prioritizeAcademicSources: z.boolean().optional(),
      unsplashEnabled: z.boolean().optional(),
      wikimediaFallbackEnabled: z.boolean().optional(),
      svgIllustrationsEnabled: z.boolean().optional(),
      maxQualityRetries: z.number().int().min(0).max(4).optional(),
      minimumQualityScore: z.number().int().min(40).max(95).optional(),
    }),
  }),
]);

async function requireAdmin() {
  const { user } = await requireAuthenticatedUser();
  const isAdmin = await checkIsAdminUser(user.id, user.email);
  if (!isAdmin) {
    throw new AppError(
      "Administrator privileges are required to access AI provider configuration.",
      403,
      "FORBIDDEN_ADMIN_ONLY"
    );
  }
  return user;
}

export async function GET() {
  try {
    await requireAdmin();

    // Never pass includeSecrets=true to API response
    const [providers, models, governance] = await Promise.all([
      getProvidersConfig({ includeSecrets: false }),
      getModelRegistry(),
      getSystemGovernanceSettings(),
    ]);

    let usageLogs: unknown[] = [];
    let usageStats = {
      totalCalls: 0,
      successCalls: 0,
      rateLimitedCalls: 0,
      errorCalls: 0,
      fallbackCalls: 0,
    };

    const admin = createAdminClient();
    if (admin) {
      try {
        const { data: logs } = await admin
          .from("ai_usage_logs")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(40);
        if (logs) {
          usageLogs = logs;
          usageStats = {
            totalCalls: logs.length,
            successCalls: logs.filter((l) => l.status === "success").length,
            rateLimitedCalls: logs.filter((l) => l.status === "rate_limited").length,
            errorCalls: logs.filter((l) => l.status === "error").length,
            fallbackCalls: logs.filter((l) => l.was_fallback).length,
          };
        }
      } catch {
        // Table may not be migrated yet
      }
    }

    return NextResponse.json({
      providers,
      models,
      governance,
      usageLogs,
      usageStats,
    });
  } catch (error) {
    return toErrorResponse(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const body = await request.json();
    const parsed = adminActionSchema.parse(body);

    if (parsed.action === "refresh_availability") {
      const models = await refreshDynamicModelAvailability();
      return NextResponse.json({ ok: true, models });
    }

    if (parsed.action === "update_provider") {
      await upsertProviderConfig({
        provider: parsed.provider as AIProviderName,
        enabled: parsed.enabled,
        apiKey: parsed.apiKey,
        baseUrl: parsed.baseUrl,
        priorityOrder: parsed.priorityOrder,
      });
      const providers = await getProvidersConfig({ includeSecrets: false });
      return NextResponse.json({ ok: true, providers });
    }

    if (parsed.action === "upsert_model") {
      await upsertModelRegistryEntry(parsed.model as AIModelEntry);
      const models = await getModelRegistry();
      return NextResponse.json({ ok: true, models });
    }

    if (parsed.action === "set_primary") {
      await setPrimaryModelForTask(
        parsed.task as AITaskType,
        parsed.provider as AIProviderName,
        parsed.modelId
      );
      const models = await getModelRegistry();
      return NextResponse.json({ ok: true, models });
    }

    if (parsed.action === "update_governance") {
      const governance = await updateSystemGovernanceSettings(parsed.settings);
      return NextResponse.json({ ok: true, governance });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return toErrorResponse(error);
  }
}
