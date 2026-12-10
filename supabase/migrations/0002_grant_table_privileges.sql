-- ============================================================================
-- SlideForge AI — Explicit Data API Table Grants
-- Migration: 0002_grant_table_privileges.sql
-- Ensures `authenticated` and `service_role` can access public tables when
-- automatic Data API table grants are disabled. RLS policies still enforce
-- row-level ownership for `authenticated`.
-- ============================================================================

GRANT USAGE ON SCHEMA public TO authenticated, service_role;

GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.presentations TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.slides TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.research_sources TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.exports TO authenticated;
GRANT SELECT, INSERT, DELETE ON TABLE public.saved_templates TO authenticated;

GRANT ALL ON TABLE
  public.profiles,
  public.presentations,
  public.slides,
  public.research_sources,
  public.exports,
  public.saved_templates
TO service_role;
