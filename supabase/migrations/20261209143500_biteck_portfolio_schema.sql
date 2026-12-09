-- ============================================================================
-- BITECK DE BONG ETHAN CADE — PORTFOLIO V2
-- Independent Supabase Schema, Indexes, RLS Policies & Storage Buckets
-- ============================================================================

-- Extensions
create extension if not exists pgcrypto;

-- 1. Helper: Updated-at trigger
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- 2. Admin Profiles (Strict allowlist — visitors cannot self-register as admin)
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default 'Biteck De Bong Ethan Cade',
  role text not null default 'admin' check (role in ('admin', 'super_admin')),
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_admin_profiles_updated_at
  before update on public.admin_profiles
  for each row execute function public.set_updated_at();

-- Helper function (SECURITY INVOKER) to verify active admin via JWT uid
create or replace function public.is_active_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.admin_profiles ap
    where ap.id = (select auth.uid())
      and ap.is_active = true
  );
$$;

-- 3. Site Settings
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default timezone('utc', now())
);

create trigger trg_site_settings_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- 4. Services (What I Do)
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  number_label text not null,
  title text not null,
  summary text not null,
  highlights jsonb not null default '[]'::jsonb,
  display_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_services_status_order on public.services(status, display_order);

create trigger trg_services_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

-- 5. Projects
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null,
  short_description text not null,
  case_study_content text not null default '',
  skills jsonb not null default '[]'::jsonb,
  live_url text not null,
  embeddable boolean not null default true,
  blocked_reason text not null default '',
  featured boolean not null default false,
  display_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_projects_status_order on public.projects(status, featured desc, display_order);

create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- 6. Project Media
create table if not exists public.project_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  bucket text not null default 'project-media',
  storage_path text not null,
  public_url text not null,
  media_type text not null check (media_type in ('image', 'video')),
  mime_type text not null,
  size_bytes bigint not null check (size_bytes > 0),
  category text not null default 'general',
  alt_text text not null default '',
  display_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_project_media_project on public.project_media(project_id, display_order);

-- 7. Achievements (Experience & Gamification)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'work' check (kind in ('work', 'badge')),
  badge_code text unique,
  title text not null,
  description text not null,
  sector text not null default 'Développement web',
  category text not null default '',
  unlock_condition text not null default '',
  verified_results text not null default '',
  date_label text not null default '',
  media_urls jsonb not null default '[]'::jsonb,
  external_links jsonb not null default '[]'::jsonb,
  display_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_achievements_status_kind on public.achievements(status, kind, display_order);

create trigger trg_achievements_updated_at
  before update on public.achievements
  for each row execute function public.set_updated_at();

-- 8. Experiments (/lab)
create table if not exists public.experiments (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text not null,
  tech_stack jsonb not null default '[]'::jsonb,
  demo_url text not null default '',
  media_urls jsonb not null default '[]'::jsonb,
  display_order integer not null default 0,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_experiments_status_order on public.experiments(status, display_order);

create trigger trg_experiments_updated_at
  before update on public.experiments
  for each row execute function public.set_updated_at();

-- 9. Articles (/journal & /journal/[slug])
create table if not exists public.articles (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  excerpt text not null,
  content_markdown text not null,
  cover_url text not null default '',
  tags jsonb not null default '[]'::jsonb,
  reading_minutes integer not null default 3,
  published_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_articles_status_published on public.articles(status, published_at desc);

create trigger trg_articles_updated_at
  before update on public.articles
  for each row execute function public.set_updated_at();

-- 10. Visitor Sessions (Privacy-first: NO plain IP addresses)
create table if not exists public.visitor_sessions (
  session_id text primary key,
  visitor_id text not null,
  source text not null default 'Direct',
  referrer text not null default '',
  device_type text not null default 'desktop' check (device_type in ('mobile', 'tablet', 'desktop')),
  started_at timestamptz not null default timezone('utc', now()),
  last_seen_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_visitor_sessions_started on public.visitor_sessions(started_at desc);
create index if not exists idx_visitor_sessions_visitor on public.visitor_sessions(visitor_id);

-- 11. Analytics Events
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  session_id text not null references public.visitor_sessions(session_id) on delete cascade,
  visitor_id text not null,
  event_type text not null check (
    event_type in (
      'session_start',
      'scene_view',
      'project_view',
      'project_external_click',
      'whatsapp_click',
      'article_view',
      'achievement_unlocked'
    )
  ),
  target text not null default '',
  source text not null default 'Direct',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_analytics_events_created on public.analytics_events(created_at desc);
create index if not exists idx_analytics_events_type on public.analytics_events(event_type);

-- 12. Contact Events
create table if not exists public.contact_events (
  id bigint generated always as identity primary key,
  session_id text references public.visitor_sessions(session_id) on delete set null,
  visitor_id text not null,
  need_domain text not null default '',
  project_brief text not null default '',
  channel text not null default 'whatsapp',
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_contact_events_created on public.contact_events(created_at desc);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

alter table public.admin_profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.services enable row level security;
alter table public.projects enable row level security;
alter table public.project_media enable row level security;
alter table public.achievements enable row level security;
alter table public.experiments enable row level security;
alter table public.articles enable row level security;
alter table public.visitor_sessions enable row level security;
alter table public.analytics_events enable row level security;
alter table public.contact_events enable row level security;

-- admin_profiles: only active admins can read their own profile
create policy "admin_profiles_select_self" on public.admin_profiles
  for select to authenticated
  using (id = (select auth.uid()) and is_active = true);

-- Public read-only policies for published content
create policy "site_settings_public_read" on public.site_settings
  for select to anon, authenticated
  using (true);

create policy "services_public_read" on public.services
  for select to anon, authenticated
  using (status = 'published' or public.is_active_admin());

create policy "projects_public_read" on public.projects
  for select to anon, authenticated
  using (status = 'published' or public.is_active_admin());

create policy "project_media_public_read" on public.project_media
  for select to anon, authenticated
  using (true);

create policy "achievements_public_read" on public.achievements
  for select to anon, authenticated
  using (status = 'published' or public.is_active_admin());

create policy "experiments_public_read" on public.experiments
  for select to anon, authenticated
  using (status = 'published' or public.is_active_admin());

create policy "articles_public_read" on public.articles
  for select to anon, authenticated
  using (status = 'published' or public.is_active_admin());

-- Admin write policies (strictly gated by public.is_active_admin())
create policy "site_settings_admin_all" on public.site_settings
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "services_admin_all" on public.services
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "projects_admin_all" on public.projects
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "project_media_admin_all" on public.project_media
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "achievements_admin_all" on public.achievements
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "experiments_admin_all" on public.experiments
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

create policy "articles_admin_all" on public.articles
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

-- Analytics & Contact: anon can INSERT limited tracking events; only admins can SELECT/DELETE
create policy "visitor_sessions_anon_insert" on public.visitor_sessions
  for insert to anon
  with check (true);

create policy "visitor_sessions_admin_read" on public.visitor_sessions
  for select to authenticated
  using (public.is_active_admin());

create policy "analytics_events_anon_insert" on public.analytics_events
  for insert to anon
  with check (true);

create policy "analytics_events_admin_read" on public.analytics_events
  for select to authenticated
  using (public.is_active_admin());

create policy "contact_events_anon_insert" on public.contact_events
  for insert to anon
  with check (true);

create policy "contact_events_admin_read" on public.contact_events
  for select to authenticated
  using (public.is_active_admin());

-- ============================================================================
-- STORAGE BUCKETS (project-media, achievements-media, journal-media, experiments-media)
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('project-media', 'project-media', true, 52428800, array['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'video/mp4', 'video/webm']),
  ('achievements-media', 'achievements-media', true, 52428800, array['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'video/mp4', 'video/webm']),
  ('journal-media', 'journal-media', true, 20971520, array['image/webp', 'image/png', 'image/jpeg', 'image/gif']),
  ('experiments-media', 'experiments-media', true, 52428800, array['image/webp', 'image/png', 'image/jpeg', 'image/gif', 'video/mp4', 'video/webm'])
on conflict (id) do nothing;

create policy "storage_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id in ('project-media', 'achievements-media', 'journal-media', 'experiments-media'));

create policy "storage_admin_insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('project-media', 'achievements-media', 'journal-media', 'experiments-media') and public.is_active_admin());

create policy "storage_admin_update" on storage.objects
  for update to authenticated
  using (bucket_id in ('project-media', 'achievements-media', 'journal-media', 'experiments-media') and public.is_active_admin())
  with check (bucket_id in ('project-media', 'achievements-media', 'journal-media', 'experiments-media') and public.is_active_admin());

create policy "storage_admin_delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('project-media', 'achievements-media', 'journal-media', 'experiments-media') and public.is_active_admin());
