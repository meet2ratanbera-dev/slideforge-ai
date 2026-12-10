import type {
  AIModelEntry,
  AIProviderName,
  AITaskType,
} from "@/types/presentation";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getAdminEmails,
  isGeminiConfigured,
  isGroqConfigured,
  isOllamaConfigured,
  isOpenRouterConfigured,
  isUnsplashConfigured,
} from "@/lib/env";
import { fetchGroqAvailableModels } from "./providers/groq";
import { fetchOpenRouterDynamicModels } from "./providers/openrouter";
import { fetchOllamaLocalModels } from "./providers/ollama";

export interface ProviderConfigRecord {
  provider: AIProviderName;
  displayName: string;
  enabled: boolean;
  hasApiKey: boolean;
  maskedApiKey?: string;
  apiKey?: string; // Server-only, stripped before sending to client
  baseUrl?: string;
  priorityOrder: number;
  configJson: Record<string, unknown>;
}

export interface SystemGovernanceSettings {
  researchMaxQueries: number;
  researchMaxSources: number;
  prioritizeAcademicSources: boolean;
  unsplashEnabled: boolean;
  wikimediaFallbackEnabled: boolean;
  svgIllustrationsEnabled: boolean;
  maxQualityRetries: number;
  minimumQualityScore: number;
}

export const DEFAULT_SYSTEM_SETTINGS: SystemGovernanceSettings = {
  researchMaxQueries: 6,
  researchMaxSources: 15,
  prioritizeAcademicSources: true,
  unsplashEnabled: true,
  wikimediaFallbackEnabled: true,
  svgIllustrationsEnabled: true,
  maxQualityRetries: 2,
  minimumQualityScore: 72,
};

/**
 * Default seed catalog. Note: `freeTierEligible` and `availabilityStatus`
 * are never hardcoded as permanently free — they are verified dynamically via
 * `refreshDynamicModelAvailability()` or configured by an administrator.
 */
export const DEFAULT_MODEL_REGISTRY: AIModelEntry[] = [
  {
    provider: "gemini",
    modelId: process.env.GEMINI_MODEL || "gemini-4-hydrogen",
    displayName: "Gemini 4 Hydrogen",
    enabled: true,
    capabilities: ["reasoning", "writing", "json_structured", "verification", "long_context"],
    contextWindow: 1048576,
    supportedOutputFormats: ["text", "json", "streaming"],
    rateLimitRpm: 60,
    rateLimitTpm: 1000000,
    freeTierEligible: false,
    availabilityStatus: "unknown",
    taskRoles: ["research_planning", "content_generation", "diagram_planning", "quality_review", "visual_planning"],
    isPrimaryFor: ["research_planning", "content_generation", "diagram_planning", "quality_review", "visual_planning"],
    fallbackPriority: 10,
  },
  {
    provider: "gemini",
    modelId: process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash-lite",
    displayName: "Gemini 3.5 Flash-Lite",
    enabled: true,
    capabilities: ["fast_inference", "writing", "json_structured", "verification"],
    contextWindow: 1048576,
    supportedOutputFormats: ["text", "json", "streaming"],
    rateLimitRpm: 120,
    rateLimitTpm: 1000000,
    freeTierEligible: false,
    availabilityStatus: "unknown",
    taskRoles: ["fast_rewriting", "content_verification", "diagram_planning"],
    isPrimaryFor: ["fast_rewriting"],
    fallbackPriority: 20,
  },
  {
    provider: "groq",
    modelId: "llama-3.3-70b-versatile",
    displayName: "Groq Llama 3.3 70B Versatile",
    enabled: true,
    capabilities: ["reasoning", "writing", "json_structured", "fast_inference", "verification"],
    contextWindow: 128000,
    supportedOutputFormats: ["text", "json"],
    rateLimitRpm: 30,
    rateLimitTpm: 12000,
    freeTierEligible: false,
    availabilityStatus: "unknown",
    taskRoles: ["content_verification", "fast_rewriting", "content_generation", "diagram_planning"],
    isPrimaryFor: ["content_verification"],
    fallbackPriority: 25,
  },
  {
    provider: "groq",
    modelId: "llama-3.1-8b-instant",
    displayName: "Groq Llama 3.1 8B Instant",
    enabled: true,
    capabilities: ["fast_inference", "json_structured"],
    contextWindow: 128000,
    supportedOutputFormats: ["text", "json"],
    rateLimitRpm: 30,
    rateLimitTpm: 6000,
    freeTierEligible: false,
    availabilityStatus: "unknown",
    taskRoles: ["fast_rewriting"],
    isPrimaryFor: [],
    fallbackPriority: 35,
  },
  {
    provider: "openrouter",
    modelId: "meta-llama/llama-3.3-70b-instruct:free",
    displayName: "OpenRouter Llama 3.3 70B Instruct",
    enabled: true,
    capabilities: ["reasoning", "writing", "json_structured", "verification"],
    contextWindow: 131072,
    supportedOutputFormats: ["text", "json"],
    rateLimitRpm: 20,
    rateLimitTpm: null,
    freeTierEligible: false,
    availabilityStatus: "unknown",
    taskRoles: ["content_verification", "content_generation", "research_planning", "quality_review"],
    isPrimaryFor: [],
    fallbackPriority: 40,
  },
  {
    provider: "openrouter",
    modelId: "deepseek/deepseek-r1:free",
    displayName: "OpenRouter DeepSeek R1",
    enabled: true,
    capabilities: ["reasoning", "verification"],
    contextWindow: 64000,
    supportedOutputFormats: ["text", "json"],
    rateLimitRpm: 20,
    rateLimitTpm: null,
    freeTierEligible: false,
    availabilityStatus: "unknown",
    taskRoles: ["research_planning", "quality_review", "content_verification"],
    isPrimaryFor: [],
    fallbackPriority: 45,
  },
  {
    provider: "ollama",
    modelId: "llama3.1:8b",
    displayName: "Ollama Local Llama 3.1 8B",
    enabled: false,
    capabilities: ["writing", "json_structured", "fast_inference"],
    contextWindow: 32768,
    supportedOutputFormats: ["text", "json"],
    rateLimitRpm: null,
    rateLimitTpm: null,
    freeTierEligible: true, // Local execution has zero API token cost
    availabilityStatus: "unknown",
    taskRoles: ["fast_rewriting", "content_generation", "content_verification"],
    isPrimaryFor: [],
    fallbackPriority: 80,
  },
];

// In-memory cache for fast server routing and zero-DB fallback
let cachedModels: AIModelEntry[] | null = null;
let cachedProviders: ProviderConfigRecord[] | null = null;
let cachedSystemSettings: SystemGovernanceSettings | null = null;

function maskSecret(key?: string | null): string | undefined {
  if (!key || key.length < 8) return undefined;
  return `${key.slice(0, 4)}••••${key.slice(-4)}`;
}

function getEnvProviderDefaults(): ProviderConfigRecord[] {
  return [
    {
      provider: "gemini",
      displayName: "Google Gemini API",
      enabled: true,
      hasApiKey: isGeminiConfigured(),
      maskedApiKey: isGeminiConfigured() ? maskSecret(process.env.GEMINI_API_KEY) : undefined,
      apiKey: isGeminiConfigured() ? process.env.GEMINI_API_KEY : undefined,
      priorityOrder: 1,
      configJson: {},
    },
    {
      provider: "groq",
      displayName: "Groq API",
      enabled: true,
      hasApiKey: isGroqConfigured(),
      maskedApiKey: isGroqConfigured() ? maskSecret(process.env.GROQ_API_KEY) : undefined,
      apiKey: isGroqConfigured() ? process.env.GROQ_API_KEY : undefined,
      baseUrl: "https://api.groq.com/openai/v1",
      priorityOrder: 2,
      configJson: {},
    },
    {
      provider: "openrouter",
      displayName: "OpenRouter API",
      enabled: true,
      hasApiKey: isOpenRouterConfigured(),
      maskedApiKey: isOpenRouterConfigured() ? maskSecret(process.env.OPENROUTER_API_KEY) : undefined,
      apiKey: isOpenRouterConfigured() ? process.env.OPENROUTER_API_KEY : undefined,
      baseUrl: "https://openrouter.ai/api/v1",
      priorityOrder: 3,
      configJson: {},
    },
    {
      provider: "ollama",
      displayName: "Ollama (Local Execution)",
      enabled: isOllamaConfigured(),
      hasApiKey: false,
      baseUrl: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434",
      priorityOrder: 4,
      configJson: {},
    },
  ];
}

export async function getProvidersConfig(options?: {
  includeSecrets?: boolean;
}): Promise<ProviderConfigRecord[]> {
  const envDefaults = getEnvProviderDefaults();
  const admin = createAdminClient();

  if (admin) {
    try {
      const { data, error } = await admin
        .from("ai_providers_config")
        .select("*")
        .order("priority_order", { ascending: true });

      if (!error && data && data.length > 0) {
        const dbMap = new Map(data.map((row) => [row.provider as AIProviderName, row]));
        const merged = envDefaults.map((def) => {
          const row = dbMap.get(def.provider);
          if (!row) return def;
          const resolvedKey = (row.api_key as string | null) || def.apiKey;
          return {
            provider: def.provider,
            displayName: (row.display_name as string) || def.displayName,
            enabled: typeof row.enabled === "boolean" ? row.enabled : def.enabled,
            hasApiKey: Boolean(resolvedKey),
            maskedApiKey: resolvedKey ? maskSecret(resolvedKey) : undefined,
            apiKey: options?.includeSecrets ? resolvedKey : undefined,
            baseUrl: (row.base_url as string | null) || def.baseUrl,
            priorityOrder: typeof row.priority_order === "number" ? row.priority_order : def.priorityOrder,
            configJson: (row.config_json as Record<string, unknown>) || {},
          };
        });
        if (options?.includeSecrets) {
          cachedProviders = merged;
        }
        return merged.sort((a, b) => a.priorityOrder - b.priorityOrder);
      }
    } catch {
      // Fallback to env/memory if migration 0003 has not been applied yet
    }
  }

  const base = cachedProviders || envDefaults;
  return base.map((p) => ({
    ...p,
    apiKey: options?.includeSecrets ? p.apiKey : undefined,
  }));
}

export async function upsertProviderConfig(input: {
  provider: AIProviderName;
  displayName?: string;
  enabled?: boolean;
  apiKey?: string | null;
  baseUrl?: string | null;
  priorityOrder?: number;
}): Promise<void> {
  const current = await getProvidersConfig({ includeSecrets: true });
  const existing = current.find((p) => p.provider === input.provider);
  const nextKey =
    input.apiKey === null
      ? undefined
      : input.apiKey && input.apiKey.trim().length > 0
      ? input.apiKey.trim()
      : existing?.apiKey;

  const updated: ProviderConfigRecord = {
    provider: input.provider,
    displayName: input.displayName || existing?.displayName || input.provider,
    enabled: input.enabled ?? existing?.enabled ?? true,
    hasApiKey: Boolean(nextKey),
    maskedApiKey: nextKey ? maskSecret(nextKey) : undefined,
    apiKey: nextKey,
    baseUrl: input.baseUrl !== undefined ? input.baseUrl || undefined : existing?.baseUrl,
    priorityOrder: input.priorityOrder ?? existing?.priorityOrder ?? 10,
    configJson: existing?.configJson || {},
  };

  cachedProviders = current.map((p) => (p.provider === input.provider ? updated : p));

  const admin = createAdminClient();
  if (admin) {
    try {
      await admin.from("ai_providers_config").upsert(
        {
          provider: updated.provider,
          display_name: updated.displayName,
          enabled: updated.enabled,
          api_key: updated.apiKey || null,
          base_url: updated.baseUrl || null,
          priority_order: updated.priorityOrder,
          config_json: updated.configJson,
        },
        { onConflict: "provider" }
      );
    } catch {
      // Keep in-memory state if table isn't migrated yet
    }
  }
}

export async function getModelRegistry(): Promise<AIModelEntry[]> {
  const admin = createAdminClient();
  if (admin) {
    try {
      const { data, error } = await admin
        .from("ai_model_registry")
        .select("*")
        .order("fallback_priority", { ascending: true });

      if (!error && data && data.length > 0) {
        const mapped: AIModelEntry[] = data.map((r) => ({
          id: r.id,
          provider: r.provider,
          modelId: r.model_id,
          displayName: r.display_name,
          enabled: r.enabled,
          capabilities: r.capabilities || [],
          contextWindow: r.context_window || 32768,
          supportedOutputFormats: r.supported_output_formats || ["text", "json"],
          rateLimitRpm: r.rate_limit_rpm,
          rateLimitTpm: r.rate_limit_tpm,
          freeTierEligible: Boolean(r.free_tier_eligible),
          availabilityStatus: r.availability_status || "unknown",
          taskRoles: r.task_roles || [],
          isPrimaryFor: r.is_primary_for || [],
          fallbackPriority: r.fallback_priority ?? 50,
          lastCheckedAt: r.last_checked_at,
        }));
        cachedModels = mapped;
        return mapped;
      }
    } catch {
      // Fallback to default catalog
    }
  }

  if (!cachedModels) {
    cachedModels = DEFAULT_MODEL_REGISTRY.map((m) => ({ ...m }));
  }
  return cachedModels;
}

export async function upsertModelRegistryEntry(entry: AIModelEntry): Promise<void> {
  const current = await getModelRegistry();
  const idx = current.findIndex(
    (m) => m.provider === entry.provider && m.modelId === entry.modelId
  );
  if (idx >= 0) {
    current[idx] = { ...current[idx], ...entry };
  } else {
    current.push(entry);
  }
  cachedModels = [...current].sort((a, b) => a.fallbackPriority - b.fallbackPriority);

  const admin = createAdminClient();
  if (admin) {
    try {
      await admin.from("ai_model_registry").upsert(
        {
          provider: entry.provider,
          model_id: entry.modelId,
          display_name: entry.displayName,
          enabled: entry.enabled,
          capabilities: entry.capabilities,
          context_window: entry.contextWindow,
          supported_output_formats: entry.supportedOutputFormats,
          rate_limit_rpm: entry.rateLimitRpm ?? null,
          rate_limit_tpm: entry.rateLimitTpm ?? null,
          free_tier_eligible: entry.freeTierEligible,
          availability_status: entry.availabilityStatus,
          task_roles: entry.taskRoles,
          is_primary_for: entry.isPrimaryFor,
          fallback_priority: entry.fallbackPriority,
          last_checked_at: entry.lastCheckedAt || new Date().toISOString(),
        },
        { onConflict: "provider,model_id" }
      );
    } catch {
      // Non-fatal if DB table is not migrated yet
    }
  }
}

export async function setPrimaryModelForTask(
  task: AITaskType,
  provider: AIProviderName,
  modelId: string
): Promise<void> {
  const models = await getModelRegistry();
  for (const model of models) {
    const isTarget = model.provider === provider && model.modelId === modelId;
    const filtered = model.isPrimaryFor.filter((t) => t !== task);
    const nextPrimary = isTarget ? [...filtered, task] : filtered;
    if (
      nextPrimary.length !== model.isPrimaryFor.length ||
      (isTarget && !model.isPrimaryFor.includes(task))
    ) {
      await upsertModelRegistryEntry({ ...model, isPrimaryFor: nextPrimary });
    }
  }
}

/**
 * Dynamically probes configured providers to update live model availability
 * and free-tier eligibility without hardcoding permanent free models.
 */
export async function refreshDynamicModelAvailability(): Promise<AIModelEntry[]> {
  const [providers, models] = await Promise.all([
    getProvidersConfig({ includeSecrets: true }),
    getModelRegistry(),
  ]);

  const providerMap = new Map(providers.map((p) => [p.provider, p]));
  const now = new Date().toISOString();

  const [groqModels, openRouterModels, ollamaModels] = await Promise.all([
    providerMap.get("groq")?.enabled && providerMap.get("groq")?.hasApiKey
      ? fetchGroqAvailableModels(providerMap.get("groq")?.apiKey)
      : Promise.resolve([]),
    providerMap.get("openrouter")?.enabled
      ? fetchOpenRouterDynamicModels(providerMap.get("openrouter")?.apiKey)
      : Promise.resolve([]),
    providerMap.get("ollama")?.enabled
      ? fetchOllamaLocalModels(providerMap.get("ollama")?.baseUrl)
      : Promise.resolve([]),
  ]);

  const groqMap = new Map(groqModels.map((m) => [m.id, m]));
  const orMap = new Map(openRouterModels.map((m) => [m.id, m]));
  const ollamaSet = new Set(ollamaModels);

  const updated: AIModelEntry[] = [];
  for (const model of models) {
    const provCfg = providerMap.get(model.provider);
    let availabilityStatus = model.availabilityStatus;
    let freeTierEligible = model.freeTierEligible;
    let contextWindow = model.contextWindow;

    if (!provCfg?.enabled) {
      availabilityStatus = "unavailable";
    } else if (model.provider === "gemini") {
      availabilityStatus = provCfg.hasApiKey ? "available" : "unavailable";
      // Gemini AI Studio free tier depends on key quota; never assume permanently free
      freeTierEligible = provCfg.hasApiKey && model.modelId.includes("flash-lite");
    } else if (model.provider === "groq") {
      if (!provCfg.hasApiKey) {
        availabilityStatus = "unavailable";
      } else if (groqMap.size > 0) {
        const live = groqMap.get(model.modelId);
        availabilityStatus = live ? "available" : "unavailable";
        if (live) contextWindow = live.contextWindow;
      } else {
        availabilityStatus = "unknown";
      }
    } else if (model.provider === "openrouter") {
      const live = orMap.get(model.modelId);
      if (live) {
        freeTierEligible = live.isFree;
        contextWindow = live.contextLength;
        availabilityStatus = provCfg.hasApiKey ? "available" : "unavailable";
      } else if (orMap.size > 0) {
        freeTierEligible = false;
        availabilityStatus = "unavailable";
      }
    } else if (model.provider === "ollama") {
      freeTierEligible = true;
      availabilityStatus = ollamaSet.has(model.modelId) ? "available" : "unavailable";
    }

    const next: AIModelEntry = {
      ...model,
      availabilityStatus,
      freeTierEligible,
      contextWindow,
      lastCheckedAt: now,
    };
    updated.push(next);
    await upsertModelRegistryEntry(next);
  }

  return updated;
}

export async function getSystemGovernanceSettings(): Promise<SystemGovernanceSettings> {
  const admin = createAdminClient();
  if (admin) {
    try {
      const { data } = await admin
        .from("system_settings")
        .select("value_json")
        .eq("key", "governance")
        .single();
      if (data?.value_json) {
        cachedSystemSettings = {
          ...DEFAULT_SYSTEM_SETTINGS,
          ...(data.value_json as Partial<SystemGovernanceSettings>),
        };
        return cachedSystemSettings;
      }
    } catch {
      // Fallback
    }
  }
  return (
    cachedSystemSettings || {
      ...DEFAULT_SYSTEM_SETTINGS,
      unsplashEnabled: isUnsplashConfigured(),
    }
  );
}

export async function updateSystemGovernanceSettings(
  patch: Partial<SystemGovernanceSettings>
): Promise<SystemGovernanceSettings> {
  const current = await getSystemGovernanceSettings();
  const next = { ...current, ...patch };
  cachedSystemSettings = next;

  const admin = createAdminClient();
  if (admin) {
    try {
      await admin
        .from("system_settings")
        .upsert({ key: "governance", value_json: next }, { onConflict: "key" });
    } catch {
      // Non-fatal
    }
  }
  return next;
}

export async function checkIsAdminUser(userId: string, email?: string | null): Promise<boolean> {
  if (email && getAdminEmails().includes(email.toLowerCase())) {
    return true;
  }
  const admin = createAdminClient();
  if (admin) {
    try {
      const { data } = await admin
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      if (data?.role === "admin") return true;
    } catch {
      // role column may not exist yet before migration
    }
  }
  return false;
}
