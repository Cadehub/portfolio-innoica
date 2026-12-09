-- Grant schema & table privileges for Supabase Data API (RLS still enforces row-level access)
grant usage on schema public to anon, authenticated;

-- Public read access for anon & authenticated
grant select on table
  public.site_settings,
  public.services,
  public.projects,
  public.project_media,
  public.achievements,
  public.experiments,
  public.articles
to anon, authenticated;

-- Analytics & contact insert access for anon
grant insert on table
  public.visitor_sessions,
  public.analytics_events,
  public.contact_events
to anon;

-- Admin full table access for authenticated (gated by RLS is_active_admin())
grant select, insert, update, delete on table
  public.admin_profiles,
  public.site_settings,
  public.services,
  public.projects,
  public.project_media,
  public.achievements,
  public.experiments,
  public.articles,
  public.visitor_sessions,
  public.analytics_events,
  public.contact_events
to authenticated;

-- Sequences / identity columns for analytics & contact inserts
grant usage, select on all sequences in schema public to anon, authenticated;

-- Execute on helper function
grant execute on function public.is_active_admin() to anon, authenticated;
