-- Allow newly inserted rows owned by auth.uid() to satisfy SELECT RLS during INSERT ... RETURNING
drop policy if exists "Members and owners can view accessible apps" on public.analytics_apps;
create policy "Members and owners can view accessible apps"
  on public.analytics_apps for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or id = any(array(select analytics_private.user_accessible_app_ids()))
  );
