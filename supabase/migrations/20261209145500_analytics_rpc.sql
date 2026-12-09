-- Secure RPC for first-party analytics (anon cannot SELECT visitor_sessions)
create or replace function public.track_portfolio_event(
  p_session_id text,
  p_visitor_id text,
  p_event_type text,
  p_target text default '',
  p_source text default 'Direct',
  p_referrer text default '',
  p_device_type text default 'desktop'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.visitor_sessions (session_id, visitor_id, source, referrer, device_type)
  values (
    left(p_session_id, 64),
    left(p_visitor_id, 64),
    coalesce(nullif(left(p_source, 80), ''), 'Direct'),
    left(coalesce(p_referrer, ''), 255),
    case when p_device_type in ('mobile', 'tablet', 'desktop') then p_device_type else 'desktop' end
  )
  on conflict (session_id) do update
    set last_seen_at = timezone('utc', now());

  if p_event_type in (
    'session_start',
    'scene_view',
    'project_view',
    'project_external_click',
    'whatsapp_click',
    'article_view',
    'achievement_unlocked'
  ) then
    insert into public.analytics_events (session_id, visitor_id, event_type, target, source)
    values (
      left(p_session_id, 64),
      left(p_visitor_id, 64),
      p_event_type,
      left(coalesce(p_target, ''), 120),
      coalesce(nullif(left(p_source, 80), ''), 'Direct')
    );
  end if;
end;
$$;

grant execute on function public.track_portfolio_event(text, text, text, text, text, text, text) to anon;
