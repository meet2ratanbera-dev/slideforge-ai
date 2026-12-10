-- ============================================================================
-- SlideForge AI — Major System Upgrade Schema
-- Migration: 0003_ai_architecture_and_upgrades.sql
-- Preserves all existing tables, RLS policies, and data.
-- ============================================================================

-- 1. Extend profiles with role for administrator access control
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'
  CHECK (role IN ('user', 'admin'));

-- 2. Extend presentations with structured pipeline metadata
ALTER TABLE public.presentations
  ADD COLUMN IF NOT EXISTS topic_analysis_json JSONB,
  ADD COLUMN IF NOT EXISTS storyline_json JSONB,
  ADD COLUMN IF NOT EXISTS quality_report_json JSONB,
  ADD COLUMN IF NOT EXISTS generation_metadata_json JSONB;

-- 3. AI Providers Configuration (Admin-managed, server-side credentials)
CREATE TABLE IF NOT EXISTS public.ai_providers_config (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL UNIQUE CHECK (provider IN ('gemini', 'groq', 'openrouter', 'ollama')),
  display_name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  api_key TEXT,
  base_url TEXT,
  priority_order INTEGER NOT NULL DEFAULT 10,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_providers_config ENABLE ROW LEVEL SECURITY;

-- Only admins can read/write provider credentials directly; service role handles server-side routing
CREATE POLICY "ai_providers_admin_all"
  ON public.ai_providers_config FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  );

-- 4. AI Model Registry
CREATE TABLE IF NOT EXISTS public.ai_model_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  provider TEXT NOT NULL CHECK (provider IN ('gemini', 'groq', 'openrouter', 'ollama')),
  model_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT true,
  capabilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  context_window INTEGER NOT NULL DEFAULT 32768,
  supported_output_formats JSONB NOT NULL DEFAULT '["text", "json"]'::jsonb,
  rate_limit_rpm INTEGER,
  rate_limit_tpm INTEGER,
  free_tier_eligible BOOLEAN NOT NULL DEFAULT false,
  availability_status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (availability_status IN ('available', 'rate_limited', 'unavailable', 'unknown')),
  task_roles JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_primary_for JSONB NOT NULL DEFAULT '[]'::jsonb,
  fallback_priority INTEGER NOT NULL DEFAULT 50,
  last_checked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (provider, model_id)
);

ALTER TABLE public.ai_model_registry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_model_registry_select_auth"
  ON public.ai_model_registry FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "ai_model_registry_admin_write"
  ON public.ai_model_registry FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  );

-- 5. AI Usage & Error Monitoring Logs
CREATE TABLE IF NOT EXISTS public.ai_usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  presentation_id UUID REFERENCES public.presentations(id) ON DELETE SET NULL,
  task_type TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  was_fallback BOOLEAN NOT NULL DEFAULT false,
  fallback_reason TEXT,
  status TEXT NOT NULL CHECK (status IN ('success', 'rate_limited', 'error')),
  latency_ms INTEGER,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_created ON public.ai_usage_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_logs_provider ON public.ai_usage_logs(provider, status);

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "ai_usage_logs_select_own_or_admin"
  ON public.ai_usage_logs FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  );

CREATE POLICY "ai_usage_logs_insert_auth"
  ON public.ai_usage_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id IS NULL OR user_id = (select auth.uid()));

-- 6. Visual Asset Library (Reusable Diagrams, Charts, Images, SVGs)
CREATE TABLE IF NOT EXISTS public.visual_assets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  presentation_id UUID REFERENCES public.presentations(id) ON DELETE SET NULL,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('diagram', 'chart', 'image', 'svg_illustration')),
  title TEXT NOT NULL,
  engine TEXT,
  spec_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  preview_svg TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_visual_assets_user ON public.visual_assets(user_id, created_at DESC);

ALTER TABLE public.visual_assets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "visual_assets_own_all"
  ON public.visual_assets FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- 7. System Settings (Research limits, image providers, global toggles)
CREATE TABLE IF NOT EXISTS public.system_settings (
  key TEXT PRIMARY KEY,
  value_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.system_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "system_settings_admin_all"
  ON public.system_settings FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles pr
      WHERE pr.id = (select auth.uid()) AND pr.role = 'admin'
    )
  );

-- Triggers for updated_at
CREATE TRIGGER trg_ai_providers_config_updated_at
  BEFORE UPDATE ON public.ai_providers_config
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER trg_ai_model_registry_updated_at
  BEFORE UPDATE ON public.ai_model_registry
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER trg_system_settings_updated_at
  BEFORE UPDATE ON public.system_settings
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

-- Grants for authenticated and service_role
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_providers_config TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_model_registry TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_usage_logs TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.visual_assets TO authenticated, service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.system_settings TO authenticated, service_role;
