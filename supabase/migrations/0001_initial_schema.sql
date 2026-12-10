-- ============================================================================
-- SlideForge AI — Initial Database Schema & Row Level Security
-- Migration: 0001_initial_schema.sql
-- ============================================================================

-- Extensions
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Private schema for internal trigger helpers (not exposed via PostgREST)
CREATE SCHEMA IF NOT EXISTS private;

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  preferences JSONB NOT NULL DEFAULT '{"theme": "system", "defaultCitationStyle": "APA", "defaultLanguage": "English"}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = id);

CREATE POLICY "profiles_insert_own"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

-- ============================================================================
-- 2. PRESENTATIONS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.presentations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  topic TEXT NOT NULL,
  description TEXT,
  presentation_type TEXT NOT NULL DEFAULT 'Business',
  slide_count INTEGER NOT NULL DEFAULT 10 CHECK (slide_count BETWEEN 1 AND 50),
  template_id TEXT NOT NULL DEFAULT 'minimalist',
  language TEXT NOT NULL DEFAULT 'English',
  research_depth TEXT NOT NULL DEFAULT 'standard' CHECK (research_depth IN ('quick', 'standard', 'deep')),
  customization JSONB NOT NULL DEFAULT '{}'::jsonb,
  outline_json JSONB,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'researching', 'outline_ready', 'generating', 'ready', 'failed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_presentations_user_id ON public.presentations(user_id);
CREATE INDEX IF NOT EXISTS idx_presentations_user_updated ON public.presentations(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_presentations_status ON public.presentations(status);

ALTER TABLE public.presentations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "presentations_select_own"
  ON public.presentations FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "presentations_insert_own"
  ON public.presentations FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "presentations_update_own"
  ON public.presentations FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "presentations_delete_own"
  ON public.presentations FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- 3. SLIDES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.slides (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  slide_number INTEGER NOT NULL CHECK (slide_number >= 1),
  slide_content_json JSONB NOT NULL,
  layout_type TEXT NOT NULL,
  speaker_notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (presentation_id, slide_number)
);

CREATE INDEX IF NOT EXISTS idx_slides_presentation_id ON public.slides(presentation_id, slide_number);

ALTER TABLE public.slides ENABLE ROW LEVEL SECURITY;

CREATE POLICY "slides_select_own"
  ON public.slides FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "slides_insert_own"
  ON public.slides FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "slides_update_own"
  ON public.slides FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "slides_delete_own"
  ON public.slides FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 4. RESEARCH SOURCES
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.research_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  source_key TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_title TEXT NOT NULL,
  publisher TEXT NOT NULL DEFAULT '',
  authority_tier TEXT NOT NULL DEFAULT 'reputable' CHECK (authority_tier IN ('government', 'academic', 'journal', 'official_report', 'reputable_news', 'web')),
  credibility_score NUMERIC(4,2) NOT NULL DEFAULT 0.70,
  publication_date TEXT,
  access_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  relevant_information TEXT NOT NULL DEFAULT '',
  verified_claims JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_research_sources_presentation_id ON public.research_sources(presentation_id);
CREATE INDEX IF NOT EXISTS idx_research_sources_authority ON public.research_sources(authority_tier);

ALTER TABLE public.research_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "research_sources_select_own"
  ON public.research_sources FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "research_sources_insert_own"
  ON public.research_sources FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "research_sources_update_own"
  ON public.research_sources FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "research_sources_delete_own"
  ON public.research_sources FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 5. EXPORTS
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.exports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  presentation_id UUID NOT NULL REFERENCES public.presentations(id) ON DELETE CASCADE,
  file_type TEXT NOT NULL CHECK (file_type IN ('pptx', 'pdf', 'png_zip', 'outline')),
  storage_path TEXT NOT NULL,
  file_size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_exports_presentation_id ON public.exports(presentation_id, created_at DESC);

ALTER TABLE public.exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exports_select_own"
  ON public.exports FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "exports_insert_own"
  ON public.exports FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

CREATE POLICY "exports_delete_own"
  ON public.exports FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.presentations p
      WHERE p.id = presentation_id AND p.user_id = (select auth.uid())
    )
  );

-- ============================================================================
-- 6. SAVED USER TEMPLATES (Dashboard "Saved templates")
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.saved_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  base_template_id TEXT NOT NULL,
  customization JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_saved_templates_user_id ON public.saved_templates(user_id);

ALTER TABLE public.saved_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "saved_templates_select_own"
  ON public.saved_templates FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "saved_templates_insert_own"
  ON public.saved_templates FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "saved_templates_delete_own"
  ON public.saved_templates FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- ============================================================================
-- 7. TRIGGERS: updated_at & Automatic Profile Creation
-- ============================================================================
CREATE OR REPLACE FUNCTION private.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER trg_presentations_updated_at
  BEFORE UPDATE ON public.presentations
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE TRIGGER trg_slides_updated_at
  BEFORE UPDATE ON public.slides
  FOR EACH ROW EXECUTE FUNCTION private.set_updated_at();

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', NEW.raw_user_meta_data ->> 'name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION private.handle_new_user();

-- ============================================================================
-- 8. STORAGE BUCKETS & POLICIES
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('slideforge-exports', 'slideforge-exports', FALSE, 52428800, ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/zip', 'text/markdown', 'application/json']),
  ('slideforge-assets', 'slideforge-assets', FALSE, 10485760, ARRAY['image/png', 'image/jpeg', 'image/webp', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'])
ON CONFLICT (id) DO NOTHING;

-- Folder convention: <user_id>/<presentation_id>/<filename>
CREATE POLICY "storage_exports_select_own"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id IN ('slideforge-exports', 'slideforge-assets')
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

CREATE POLICY "storage_exports_insert_own"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('slideforge-exports', 'slideforge-assets')
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

CREATE POLICY "storage_exports_update_own"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('slideforge-exports', 'slideforge-assets')
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id IN ('slideforge-exports', 'slideforge-assets')
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );

CREATE POLICY "storage_exports_delete_own"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('slideforge-exports', 'slideforge-assets')
    AND (select auth.uid())::text = (storage.foldername(name))[1]
  );
