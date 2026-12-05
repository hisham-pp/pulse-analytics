-- Enable Supabase Realtime on analytics_events for live dashboard auto-updates
-- and remove redundant prefix-covered single-column indexes.

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'analytics_events'
  ) then
    alter publication supabase_realtime add table public.analytics_events;
  end if;
end $$;

drop index if exists public.idx_analytics_events_app_visitor;
drop index if exists public.idx_analytics_events_app_session;
drop index if exists public.idx_analytics_events_app_path;
