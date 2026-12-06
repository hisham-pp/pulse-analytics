-- Project Membership & Role-Based Access Control (Owner / Admin / Editor / Viewer)
-- Defines public.project_role enum, analytics_app_members table,
-- non-recursive private RLS helper functions, integrity triggers, and role-aware RLS policies.

-- 1. Reusable project role enum across schema, functions, and policies
do $$
begin
  if not exists (
    select 1
    from pg_type t
    join pg_namespace n on n.oid = t.typnamespace
    where n.nspname = 'public'
      and t.typname = 'project_role'
  ) then
    create type public.project_role as enum ('owner', 'admin', 'editor', 'viewer');
  end if;
end $$;

-- 2. Project members table (Admin / Editor / Viewer; Owner lives on analytics_apps.owner_id)
create table if not exists public.analytics_app_members (
  id uuid primary key default gen_random_uuid(),
  app_id uuid not null references public.analytics_apps(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.project_role not null default 'viewer'::public.project_role,
  invited_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint analytics_app_members_app_user_unique unique (app_id, user_id),
  constraint analytics_app_members_role_not_owner check (role <> 'owner'::public.project_role)
);

-- Migrate existing role column from text to public.project_role if needed
do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'analytics_app_members'
      and column_name = 'role'
      and udt_name <> 'project_role'
  ) then
    drop policy if exists "Owners can add project members" on public.analytics_app_members;
    drop policy if exists "Owners can update project member roles" on public.analytics_app_members;
    drop policy if exists "Owners and admins can add project members" on public.analytics_app_members;
    drop policy if exists "Owners and admins can update project member roles" on public.analytics_app_members;
    alter table public.analytics_app_members
      drop constraint if exists analytics_app_members_role_check;
    alter table public.analytics_app_members
      alter column role drop default;
    alter table public.analytics_app_members
      alter column role type public.project_role using role::public.project_role;
    alter table public.analytics_app_members
      alter column role set default 'viewer'::public.project_role;
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conname = 'analytics_app_members_role_not_owner'
      and conrelid = 'public.analytics_app_members'::regclass
  ) then
    alter table public.analytics_app_members
      add constraint analytics_app_members_role_not_owner
      check (role <> 'owner'::public.project_role);
  end if;
end $$;

create index if not exists idx_analytics_app_members_user_id
  on public.analytics_app_members (user_id);

create index if not exists idx_analytics_app_members_invited_by
  on public.analytics_app_members (invited_by);

-- 3. Integrity triggers
create or replace function analytics_private.guard_app_member_write()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
begin
  select owner_id into v_owner_id
  from public.analytics_apps
  where id = new.app_id;

  if v_owner_id is not null and new.user_id = v_owner_id then
    raise exception 'Project owner cannot be added as a member';
  end if;

  if new.role = 'owner'::public.project_role then
    raise exception 'Owner role cannot be assigned in project members';
  end if;

  if tg_op = 'UPDATE' then
    if new.app_id is distinct from old.app_id or new.user_id is distinct from old.user_id then
      raise exception 'Cannot reassign membership app_id or user_id';
    end if;
    new.updated_at := now();
  end if;

  return new;
end;
$$;

revoke all on function analytics_private.guard_app_member_write()
  from public, anon, authenticated;

create or replace trigger trg_analytics_app_members_guard
  before insert or update on public.analytics_app_members
  for each row
  execute function analytics_private.guard_app_member_write();

create or replace function analytics_private.guard_analytics_app_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user not in ('postgres', 'service_role') then
    if new.owner_id is distinct from old.owner_id then
      raise exception 'Cannot transfer project ownership';
    end if;
    if new.slug is distinct from old.slug and old.owner_id <> (select auth.uid()) then
      raise exception 'Only the project owner can change the project slug';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function analytics_private.guard_analytics_app_update()
  from public, anon, authenticated;

create or replace trigger trg_analytics_apps_guard_update
  before update on public.analytics_apps
  for each row
  execute function analytics_private.guard_analytics_app_update();

-- 4. Non-recursive private RLS helper functions (unexposed schema, explicit auth.uid() guard)
create or replace function analytics_private.get_user_app_role(p_app_id uuid)
returns public.project_role
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when (select auth.uid()) is null then null::public.project_role
    when exists (
      select 1
      from public.analytics_apps a
      where a.id = p_app_id
        and a.owner_id = (select auth.uid())
    ) then 'owner'::public.project_role
    else (
      select m.role
      from public.analytics_app_members m
      where m.app_id = p_app_id
        and m.user_id = (select auth.uid())
    )
  end;
$$;

create or replace function analytics_private.user_accessible_app_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.id
  from public.analytics_apps a
  where (select auth.uid()) is not null
    and a.owner_id = (select auth.uid())
  union
  select m.app_id
  from public.analytics_app_members m
  where (select auth.uid()) is not null
    and m.user_id = (select auth.uid());
$$;

create or replace function analytics_private.user_editable_app_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.id
  from public.analytics_apps a
  where (select auth.uid()) is not null
    and a.owner_id = (select auth.uid())
  union
  select m.app_id
  from public.analytics_app_members m
  where (select auth.uid()) is not null
    and m.user_id = (select auth.uid())
    and m.role in ('admin'::public.project_role, 'editor'::public.project_role);
$$;

create or replace function analytics_private.user_admin_app_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.id
  from public.analytics_apps a
  where (select auth.uid()) is not null
    and a.owner_id = (select auth.uid())
  union
  select m.app_id
  from public.analytics_app_members m
  where (select auth.uid()) is not null
    and m.user_id = (select auth.uid())
    and m.role = 'admin'::public.project_role;
$$;

create or replace function analytics_private.user_owned_app_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select a.id
  from public.analytics_apps a
  where (select auth.uid()) is not null
    and a.owner_id = (select auth.uid());
$$;

grant usage on schema analytics_private to authenticated;
revoke all on function analytics_private.get_user_app_role(uuid) from public, anon;
grant execute on function analytics_private.get_user_app_role(uuid) to authenticated;

revoke all on function analytics_private.user_accessible_app_ids() from public, anon;
grant execute on function analytics_private.user_accessible_app_ids() to authenticated;

revoke all on function analytics_private.user_editable_app_ids() from public, anon;
grant execute on function analytics_private.user_editable_app_ids() to authenticated;

revoke all on function analytics_private.user_admin_app_ids() from public, anon;
grant execute on function analytics_private.user_admin_app_ids() to authenticated;

revoke all on function analytics_private.user_owned_app_ids() from public, anon;
grant execute on function analytics_private.user_owned_app_ids() to authenticated;

-- 5. RLS policies on analytics_app_members
alter table public.analytics_app_members enable row level security;

revoke all on public.analytics_app_members from public, anon;
grant select, insert, update, delete on public.analytics_app_members to authenticated;

drop policy if exists "Members and owners can view project members" on public.analytics_app_members;
create policy "Members and owners can view project members"
  on public.analytics_app_members for select
  to authenticated
  using (app_id = any(array(select analytics_private.user_accessible_app_ids())));

drop policy if exists "Owners can add project members" on public.analytics_app_members;
drop policy if exists "Owners and admins can add project members" on public.analytics_app_members;
create policy "Owners and admins can add project members"
  on public.analytics_app_members for insert
  to authenticated
  with check (
    app_id = any(array(select analytics_private.user_admin_app_ids()))
    and role in (
      'admin'::public.project_role,
      'editor'::public.project_role,
      'viewer'::public.project_role
    )
  );

drop policy if exists "Owners can update project member roles" on public.analytics_app_members;
drop policy if exists "Owners and admins can update project member roles" on public.analytics_app_members;
create policy "Owners and admins can update project member roles"
  on public.analytics_app_members for update
  to authenticated
  using (app_id = any(array(select analytics_private.user_admin_app_ids())))
  with check (
    app_id = any(array(select analytics_private.user_admin_app_ids()))
    and role in (
      'admin'::public.project_role,
      'editor'::public.project_role,
      'viewer'::public.project_role
    )
  );

drop policy if exists "Owners can remove members or members can leave" on public.analytics_app_members;
drop policy if exists "Owners and admins can remove members or members can leave" on public.analytics_app_members;
create policy "Owners and admins can remove members or members can leave"
  on public.analytics_app_members for delete
  to authenticated
  using (
    app_id = any(array(select analytics_private.user_admin_app_ids()))
    or (select auth.uid()) = user_id
  );

-- 6. Update policies on analytics_apps, analytics_events, analytics_special_events
drop policy if exists "Owners can view their apps" on public.analytics_apps;
drop policy if exists "Members and owners can view accessible apps" on public.analytics_apps;
create policy "Members and owners can view accessible apps"
  on public.analytics_apps for select
  to authenticated
  using (id = any(array(select analytics_private.user_accessible_app_ids())));

drop policy if exists "Owners can update their apps" on public.analytics_apps;
drop policy if exists "Owners and editors can update apps" on public.analytics_apps;
drop policy if exists "Owners, admins, and editors can update apps" on public.analytics_apps;
create policy "Owners, admins, and editors can update apps"
  on public.analytics_apps for update
  to authenticated
  using (id = any(array(select analytics_private.user_editable_app_ids())))
  with check (id = any(array(select analytics_private.user_editable_app_ids())));

drop policy if exists "Owners can read events for their apps" on public.analytics_events;
drop policy if exists "Members and owners can read events for accessible apps" on public.analytics_events;
create policy "Members and owners can read events for accessible apps"
  on public.analytics_events for select
  to authenticated
  using (app_id = any(array(select analytics_private.user_accessible_app_ids())));

drop policy if exists "Owners can view special events for their apps" on public.analytics_special_events;
drop policy if exists "Members and owners can view special events for accessible apps" on public.analytics_special_events;
create policy "Members and owners can view special events for accessible apps"
  on public.analytics_special_events for select
  to authenticated
  using (app_id = any(array(select analytics_private.user_accessible_app_ids())));

drop policy if exists "Owners can create special events for their apps" on public.analytics_special_events;
drop policy if exists "Owners and editors can create special events" on public.analytics_special_events;
drop policy if exists "Owners, admins, and editors can create special events" on public.analytics_special_events;
create policy "Owners, admins, and editors can create special events"
  on public.analytics_special_events for insert
  to authenticated
  with check (app_id = any(array(select analytics_private.user_editable_app_ids())));

drop policy if exists "Owners can update special events for their apps" on public.analytics_special_events;
drop policy if exists "Owners and editors can update special events" on public.analytics_special_events;
drop policy if exists "Owners, admins, and editors can update special events" on public.analytics_special_events;
create policy "Owners, admins, and editors can update special events"
  on public.analytics_special_events for update
  to authenticated
  using (app_id = any(array(select analytics_private.user_editable_app_ids())))
  with check (app_id = any(array(select analytics_private.user_editable_app_ids())));

drop policy if exists "Owners can delete special events for their apps" on public.analytics_special_events;
drop policy if exists "Owners and editors can delete special events" on public.analytics_special_events;
drop policy if exists "Owners, admins, and editors can delete special events" on public.analytics_special_events;
create policy "Owners, admins, and editors can delete special events"
  on public.analytics_special_events for delete
  to authenticated
  using (app_id = any(array(select analytics_private.user_editable_app_ids())));
