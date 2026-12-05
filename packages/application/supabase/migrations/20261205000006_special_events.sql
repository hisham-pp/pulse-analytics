-- Per-project Special / Custom Event Registry (with Iconify icons, colors, categories, and goal flags)

create table if not exists public.analytics_special_events (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.analytics_apps(id) on delete cascade,
  event_key text not null,
  name text not null,
  description text,
  icon text not null default 'lucide:sparkles',
  color text not null default '#6366f1',
  category text not null default 'custom',
  is_goal boolean not null default false,
  expected_props text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint analytics_special_events_app_key_unique unique (app_id, event_key),
  constraint analytics_special_events_event_key_len check (
    char_length(trim(event_key)) between 1 and 160
  ),
  constraint analytics_special_events_name_len check (
    char_length(trim(name)) between 1 and 120
  ),
  constraint analytics_special_events_icon_len check (
    char_length(trim(icon)) between 1 and 120
  ),
  constraint analytics_special_events_color_hex check (
    color ~ '^#[0-9A-Fa-f]{6}$'
  ),
  constraint analytics_special_events_category_len check (
    char_length(trim(category)) between 1 and 60
  )
);

create or replace function public.set_special_events_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_analytics_special_events_updated_at on public.analytics_special_events;
create trigger trg_analytics_special_events_updated_at
  before update on public.analytics_special_events
  for each row
  execute function public.set_special_events_updated_at();

alter table public.analytics_special_events enable row level security;

revoke all on public.analytics_special_events from public, anon;
grant select, insert, update, delete on public.analytics_special_events to authenticated;

create policy "Owners can view special events for their apps"
  on public.analytics_special_events for select
  to authenticated
  using (
    app_id in (
      select a.id
      from public.analytics_apps a
      where a.owner_id = (select auth.uid())
    )
  );

create policy "Owners can create special events for their apps"
  on public.analytics_special_events for insert
  to authenticated
  with check (
    app_id in (
      select a.id
      from public.analytics_apps a
      where a.owner_id = (select auth.uid())
    )
  );

create policy "Owners can update special events for their apps"
  on public.analytics_special_events for update
  to authenticated
  using (
    app_id in (
      select a.id
      from public.analytics_apps a
      where a.owner_id = (select auth.uid())
    )
  )
  with check (
    app_id in (
      select a.id
      from public.analytics_apps a
      where a.owner_id = (select auth.uid())
    )
  );

create policy "Owners can delete special events for their apps"
  on public.analytics_special_events for delete
  to authenticated
  using (
    app_id in (
      select a.id
      from public.analytics_apps a
      where a.owner_id = (select auth.uid())
    )
  );
