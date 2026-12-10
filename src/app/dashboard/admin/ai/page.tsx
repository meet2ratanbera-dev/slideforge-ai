"use client";

import * as React from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
  Sliders,
} from "lucide-react";
import { toast } from "sonner";
import type { AIModelEntry, AIProviderName, AITaskType } from "@/types/presentation";
import type {
  ProviderConfigRecord,
  SystemGovernanceSettings,
} from "@/lib/ai/registry";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TASKS: { id: AITaskType; label: string; hint: string }[] = [
  { id: "research_planning", label: "Research Planning", hint: "Capable reasoning model" },
  { id: "content_generation", label: "Content Generation", hint: "Strong writing & instruction following" },
  { id: "content_verification", label: "Content Verification", hint: "Separate model where available" },
  { id: "diagram_planning", label: "Diagram Planning", hint: "Structured JSON generation" },
  { id: "quality_review", label: "Slide Quality Review", hint: "Capable reasoning & audit model" },
  { id: "fast_rewriting", label: "Fast Rewriting", hint: "Low-latency fast inference model" },
];

interface UsageLogItem {
  id: string;
  task_type: string;
  provider: string;
  model_id: string;
  was_fallback: boolean;
  fallback_reason?: string;
  status: string;
  latency_ms?: number;
  error_message?: string;
  created_at: string;
}

export default function AdminAIConfigPage() {
  const [loading, setLoading] = React.useState(true);
  const [forbidden, setForbidden] = React.useState(false);
  const [refreshing, setRefreshing] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  const [providers, setProviders] = React.useState<ProviderConfigRecord[]>([]);
  const [models, setModels] = React.useState<AIModelEntry[]>([]);
  const [governance, setGovernance] = React.useState<SystemGovernanceSettings | null>(null);
  const [usageLogs, setUsageLogs] = React.useState<UsageLogItem[]>([]);
  const [usageStats, setUsageStats] = React.useState({
    totalCalls: 0,
    successCalls: 0,
    rateLimitedCalls: 0,
    errorCalls: 0,
    fallbackCalls: 0,
  });

  const [keyDrafts, setKeyDrafts] = React.useState<Record<string, string>>({});
  const [baseUrlDrafts, setBaseUrlDrafts] = React.useState<Record<string, string>>({});

  const loadConfig = React.useCallback(async () => {
    setLoading(true);
    setForbidden(false);
    try {
      const res = await fetch("/api/admin/ai-config");
      if (res.status === 403) {
        setForbidden(true);
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Failed to load admin configuration");
      setProviders(data.providers || []);
      setModels(data.models || []);
      setGovernance(data.governance || null);
      setUsageLogs(data.usageLogs || []);
      if (data.usageStats) setUsageStats(data.usageStats);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to load configuration");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const postAction = async (payload: Record<string, unknown>) => {
    const res = await fetch("/api/admin/ai-config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error?.message || "Update failed");
    return data;
  };

  const handleRefreshAvailability = async () => {
    setRefreshing(true);
    try {
      const data = await postAction({ action: "refresh_availability" });
      setModels(data.models || []);
      toast.success("Checked live availability & dynamic free-tier eligibility across providers.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Refresh failed");
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveProvider = async (prov: ProviderConfigRecord, enabledOverride?: boolean) => {
    setSaving(true);
    try {
      const apiKey = keyDrafts[prov.provider];
      const baseUrl = baseUrlDrafts[prov.provider];
      const data = await postAction({
        action: "update_provider",
        provider: prov.provider,
        enabled: enabledOverride ?? prov.enabled,
        ...(apiKey ? { apiKey } : {}),
        ...(baseUrl !== undefined ? { baseUrl } : {}),
      });
      setProviders(data.providers || []);
      setKeyDrafts((d) => ({ ...d, [prov.provider]: "" }));
      toast.success(`Saved ${prov.displayName} configuration.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save provider");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleModel = async (model: AIModelEntry, enabled: boolean) => {
    try {
      const data = await postAction({
        action: "upsert_model",
        model: { ...model, enabled },
      });
      setModels(data.models || []);
      toast.success(`${model.displayName} ${enabled ? "enabled" : "disabled"}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update model");
    }
  };

  const handleSetPrimary = async (task: AITaskType, value: string) => {
    const [provider, ...rest] = value.split("::");
    const modelId = rest.join("::");
    try {
      const data = await postAction({
        action: "set_primary",
        task,
        provider: provider as AIProviderName,
        modelId,
      });
      setModels(data.models || []);
      toast.success(`Updated primary model for ${task.replace(/_/g, " ")}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to assign primary model");
    }
  };

  const handleSaveGovernance = async () => {
    if (!governance) return;
    setSaving(true);
    try {
      const data = await postAction({
        action: "update_governance",
        settings: governance,
      });
      setGovernance(data.governance);
      toast.success("Saved research & image provider governance limits.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (forbidden) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-destructive" />
        <h1 className="mt-4 text-xl font-bold text-foreground">Administrator Access Required</h1>
        <p className="mt-2 text-sm text-muted">
          API credentials, model registry controls, and usage telemetry are restricted to
          administrators. Add your email to <code>ADMIN_EMAILS</code> in <code>.env.local</code> or
          set <code>profiles.role = &apos;admin&apos;</code> in Supabase.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Badge variant="default">Administrator Only</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            AI Router, Model Registry &amp; Governance
          </h1>
          <p className="mt-1 text-sm text-muted">
            Configure multi-provider credentials (server-side only), task routing, fallback priorities, and research limits.
          </p>
        </div>
        <Button onClick={handleRefreshAvailability} disabled={refreshing}>
          {refreshing ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>Check Live Availability</span>
        </Button>
      </div>

      {/* Telemetry Summary */}
      <div className="grid gap-4 sm:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted">Recent AI Calls</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold text-foreground">{usageStats.totalCalls}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted">Success Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold text-secondary">
              {usageStats.totalCalls > 0
                ? `${Math.round((usageStats.successCalls / usageStats.totalCalls) * 100)}%`
                : "100%"}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted">Fallbacks Triggered</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold text-primary">{usageStats.fallbackCalls}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase tracking-wider text-muted">Quota / Errors</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-mono text-2xl font-bold text-destructive">
              {usageStats.rateLimitedCalls + usageStats.errorCalls}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* AI Providers */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-primary" />
            <span>AI Providers (Server-Side Credentials)</span>
          </CardTitle>
          <CardDescription>
            Keys are stored server-side only and never sent back to the browser.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          {providers.map((prov) => (
            <div
              key={prov.provider}
              className="rounded-xl border border-border bg-surface-muted/40 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-foreground">{prov.displayName}</p>
                  <p className="text-xs text-muted">
                    {prov.provider === "ollama"
                      ? "Local execution server"
                      : prov.hasApiKey
                      ? `Configured (${prov.maskedApiKey || "env"})`
                      : "No API key configured"}
                  </p>
                </div>
                <Switch
                  checked={prov.enabled}
                  onCheckedChange={(checked) => handleSaveProvider(prov, checked)}
                />
              </div>

              {prov.provider !== "ollama" ? (
                <Input
                  type="password"
                  value={keyDrafts[prov.provider] || ""}
                  onChange={(e) =>
                    setKeyDrafts((d) => ({ ...d, [prov.provider]: e.target.value }))
                  }
                  placeholder={`Enter new ${prov.displayName} API key...`}
                  className="h-8 text-xs"
                />
              ) : (
                <Input
                  value={baseUrlDrafts[prov.provider] ?? prov.baseUrl ?? "http://127.0.0.1:11434"}
                  onChange={(e) =>
                    setBaseUrlDrafts((d) => ({ ...d, [prov.provider]: e.target.value }))
                  }
                  placeholder="http://127.0.0.1:11434"
                  className="h-8 text-xs"
                />
              )}

              <Button
                size="sm"
                variant="outline"
                disabled={saving}
                onClick={() => handleSaveProvider(prov)}
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save {prov.provider}</span>
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Central AI Task Routing */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-primary" />
            <span>Task-Based Primary Model Routing</span>
          </CardTitle>
          <CardDescription>
            Assign specialized models per pipeline task; automatic exponential-backoff fallback activates if a primary hits quota.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {TASKS.map((t) => {
            const currentPrimary = models.find((m) => m.isPrimaryFor.includes(t.id));
            const currentValue = currentPrimary
              ? `${currentPrimary.provider}::${currentPrimary.modelId}`
              : "";
            return (
              <div key={t.id} className="rounded-xl border border-border p-3.5 space-y-2">
                <div>
                  <p className="text-xs font-semibold text-foreground">{t.label}</p>
                  <p className="text-[11px] text-muted">{t.hint}</p>
                </div>
                <Select
                  value={currentValue}
                  onValueChange={(val) => handleSetPrimary(t.id, val)}
                >
                  <SelectTrigger className="h-8 text-xs">
                    <SelectValue placeholder="Auto-select by capability" />
                  </SelectTrigger>
                  <SelectContent>
                    {models
                      .filter((m) => m.enabled)
                      .map((m) => (
                        <SelectItem
                          key={`${m.provider}::${m.modelId}`}
                          value={`${m.provider}::${m.modelId}`}
                        >
                          {m.provider} · {m.displayName}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Model Registry Table */}
      <Card>
        <CardHeader>
          <CardTitle>Model Registry &amp; Dynamic Availability</CardTitle>
          <CardDescription>
            Capabilities, context windows, rate limits, and live free-tier verification.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {models.map((m) => (
            <div
              key={`${m.provider}-${m.modelId}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border p-3.5"
            >
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="default">{m.provider}</Badge>
                  <span className="text-sm font-semibold text-foreground">{m.displayName}</span>
                  <code className="text-[11px] text-muted">{m.modelId}</code>
                  {m.freeTierEligible && <Badge variant="teal">Dynamic Free Eligible</Badge>}
                  <Badge
                    variant={
                      m.availabilityStatus === "available"
                        ? "teal"
                        : m.availabilityStatus === "unavailable"
                        ? "default"
                        : "neutral"
                    }
                  >
                    {m.availabilityStatus}
                  </Badge>
                </div>
                <p className="text-xs text-muted">
                  Context: {(m.contextWindow / 1000).toFixed(0)}k · Capabilities:{" "}
                  {m.capabilities.join(", ")} · Fallback Priority: #{m.fallbackPriority}
                </p>
              </div>

              <Switch
                checked={m.enabled}
                onCheckedChange={(checked) => handleToggleModel(m, checked)}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Research & Image Governance */}
      {governance && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sliders className="h-4 w-4 text-primary" />
              <span>Research Limits &amp; Image Providers</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Max Research Queries
                </label>
                <Input
                  type="number"
                  min={1}
                  max={12}
                  value={governance.researchMaxQueries}
                  onChange={(e) =>
                    setGovernance({
                      ...governance,
                      researchMaxQueries: Number(e.target.value) || 6,
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Max Research Sources
                </label>
                <Input
                  type="number"
                  min={2}
                  max={25}
                  value={governance.researchMaxSources}
                  onChange={(e) =>
                    setGovernance({
                      ...governance,
                      researchMaxSources: Number(e.target.value) || 15,
                    })
                  }
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Minimum QA Score
                </label>
                <Input
                  type="number"
                  min={40}
                  max={95}
                  value={governance.minimumQualityScore}
                  onChange={(e) =>
                    setGovernance({
                      ...governance,
                      minimumQualityScore: Number(e.target.value) || 72,
                    })
                  }
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {[
                {
                  key: "prioritizeAcademicSources" as const,
                  label: "Prioritize Academic & Government Sources",
                },
                { key: "unsplashEnabled" as const, label: "Enable Unsplash Photography API" },
                {
                  key: "wikimediaFallbackEnabled" as const,
                  label: "Enable Wikimedia Open-License Fallback",
                },
                {
                  key: "svgIllustrationsEnabled" as const,
                  label: "Enable Custom SVG Technical Illustrations",
                },
              ].map((toggle) => (
                <div
                  key={toggle.key}
                  className="flex items-center justify-between rounded-lg border border-border p-3"
                >
                  <span className="text-xs font-medium text-foreground">{toggle.label}</span>
                  <Switch
                    checked={Boolean(governance[toggle.key])}
                    onCheckedChange={(v) =>
                      setGovernance({ ...governance, [toggle.key]: v })
                    }
                  />
                </div>
              ))}
            </div>

            <Button onClick={handleSaveGovernance} disabled={saving}>
              <Save className="h-4 w-4" />
              <span>Save Governance Settings</span>
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Usage & Error Log */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <span>Recent AI Execution &amp; Error Logs</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {usageLogs.length === 0 ? (
            <p className="text-xs text-muted">No AI execution logs recorded yet.</p>
          ) : (
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {usageLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    {log.status === "success" ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-secondary" />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                    )}
                    <span className="font-mono font-semibold text-foreground">
                      {log.provider}/{log.model_id}
                    </span>
                    <Badge variant="neutral">{log.task_type}</Badge>
                    {log.was_fallback && <Badge variant="default">Fallback</Badge>}
                  </div>
                  <div className="flex items-center gap-3 text-muted">
                    {log.latency_ms && <span>{log.latency_ms}ms</span>}
                    {log.error_message && (
                      <span className="max-w-xs truncate text-destructive">{log.error_message}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
