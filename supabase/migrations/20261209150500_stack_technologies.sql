-- Stack Technologies table, RLS, Storage bucket, and confirmed tools seed
create table if not exists public.stack_technologies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text not null check (
    category in (
      'DEVELOPMENT',
      'AUTOMATION & AI',
      'MARKETING & ADVERTISING',
      'CREATIVE & CONTENT'
    )
  ),
  description text not null default '',
  logo_url text not null default '',
  project_slugs jsonb not null default '[]'::jsonb,
  display_order integer not null default 0,
  status text not null default 'published' check (status in ('draft', 'published', 'archived')),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_stack_technologies_cat_order
  on public.stack_technologies(category, status, display_order);

create trigger trg_stack_technologies_updated_at
  before update on public.stack_technologies
  for each row execute function public.set_updated_at();

alter table public.stack_technologies enable row level security;

create policy "stack_technologies_public_read" on public.stack_technologies
  for select to anon, authenticated
  using (status = 'published' or public.is_active_admin());

create policy "stack_technologies_admin_all" on public.stack_technologies
  for all to authenticated
  using (public.is_active_admin())
  with check (public.is_active_admin());

grant select on table public.stack_technologies to anon, authenticated;
grant select, insert, update, delete on table public.stack_technologies to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('stack-media', 'stack-media', true, 10485760, array['image/webp', 'image/png', 'image/jpeg', 'image/svg+xml'])
on conflict (id) do nothing;

create policy "stack_storage_public_read" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'stack-media');

create policy "stack_storage_admin_all" on storage.objects
  for all to authenticated
  using (bucket_id = 'stack-media' and public.is_active_admin())
  with check (bucket_id = 'stack-media' and public.is_active_admin());
