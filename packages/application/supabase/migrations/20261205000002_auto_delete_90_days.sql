-- Auto-delete analytics events older than 90 days via pg_cron

create extension if not exists pg_cron with schema pg_catalog;

-- Index on created_at so time-based retention purges use an index scan
create index if not exists idx_analytics_events_created_at
  on public.analytics_events (created_at);

-- Unexposed schema for internal retention helpers (not accessible via Data API)
create schema if not exists analytics_private;
revoke all on schema analytics_private from public, anon, authenticated;

create or replace function analytics_private.purge_old_analytics_events(
  retention_days int default 90,
  batch_size int default 50000
)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  deleted_count bigint := 0;
begin
  with doomed as (
    select id
    from public.analytics_events
    where created_at < now() - make_interval(days => retention_days)
    order by created_at asc
    limit batch_size
  )
  delete from public.analytics_events e
  using doomed d
  where e.id = d.id;

  get diagnostics deleted_count = row_count;
  return deleted_count;
end;
$$;

revoke all on function analytics_private.purge_old_analytics_events(int, int)
  from public, anon, authenticated;

-- Run hourly at :15 UTC in bounded batches to keep locks/bloat minimal
select cron.schedule(
  'purge-analytics-events-90d',
  '15 * * * *',
  $$ select analytics_private.purge_old_analytics_events(90, 50000); $$
);

-- Keep pg_cron run history pruned (30 days)
select cron.schedule(
  'prune-cron-job-run-details',
  '30 3 * * 0',
  $$ delete from cron.job_run_details where end_time < now() - interval '30 days'; $$
);
