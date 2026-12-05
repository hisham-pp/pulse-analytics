-- Pulse Analytics Database Schema
-- Run this migration in your Supabase SQL Editor or via Supabase CLI

create extension if not exists pgcrypto;

-- 1. Registered applications (multi-app support)
create table if not exists public.analytics_apps (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  slug text not null unique,
  allowed_origins text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_apps_owner_id
  on public.analytics_apps (owner_id);

alter table public.analytics_apps enable row level security;

create policy "Owners can view their apps"
  on public.analytics_apps for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy "Owners can create apps"
  on public.analytics_apps for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy "Owners can update their apps"
  on public.analytics_apps for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

create policy "Owners can delete their apps"
  on public.analytics_apps for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- 2. Collected analytics events (pageviews, clicks, custom events, leave/duration)
create table if not exists public.analytics_events (
  id bigint generated always as identity primary key,
  app_id uuid not null references public.analytics_apps(id) on delete cascade,
  event_type text not null check (event_type in ('pageview', 'click', 'custom', 'leave')),
  event_name text,
  path text not null,
  url text,
  title text,
  referrer text,

  -- Visitor, session, and optional identified user
  visitor_id text not null,
  session_id text not null,
  user_id text,
  user_email text,
  user_traits jsonb not null default '{}'::jsonb,

  -- Geo (populated from Vercel / proxy headers)
  country text,
  region text,
  city text,

  -- Client environment
  browser text,
  browser_version text,
  os text,
  os_version text,
  device_type text,
  screen_width int,
  screen_height int,
  viewport_width int,
  viewport_height int,
  language text,
  timezone text,

  -- Click tracking details
  click_tag text,
  click_text text,
  click_selector text,
  click_href text,
  click_x int,
  click_y int,
  click_x_pct numeric(5, 2),
  click_y_pct numeric(5, 2),

  -- Engagement & marketing
  duration_ms int,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  props jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now()
);

create index if not exists idx_analytics_events_app_created
  on public.analytics_events (app_id, created_at desc);

create index if not exists idx_analytics_events_app_type_created
  on public.analytics_events (app_id, event_type, created_at desc);

create index if not exists idx_analytics_events_app_visitor
  on public.analytics_events (app_id, visitor_id);

create index if not exists idx_analytics_events_app_session
  on public.analytics_events (app_id, session_id);

create index if not exists idx_analytics_events_app_path
  on public.analytics_events (app_id, path);

alter table public.analytics_events enable row level security;

create policy "Owners can read events for their apps"
  on public.analytics_events for select
  to authenticated
  using (
    exists (
      select 1
      from public.analytics_apps a
      where a.id = analytics_events.app_id
        and a.owner_id = (select auth.uid())
    )
  );
