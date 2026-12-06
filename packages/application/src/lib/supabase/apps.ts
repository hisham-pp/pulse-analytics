import type { SupabaseClient } from "@supabase/supabase-js";
import type { AnalyticsApp, ProjectRole } from "@/lib/types";
import { isProjectRole } from "@/lib/project-roles";

export async function attachRolesToApps(
  supabase: SupabaseClient,
  userId: string,
  apps: AnalyticsApp[],
): Promise<AnalyticsApp[]> {
  if (apps.length === 0) return [];

  const nonOwnedIds = apps
    .filter((app) => app.owner_id !== userId)
    .map((app) => app.id);

  const memberRoles = new Map<string, ProjectRole>();

  if (nonOwnedIds.length > 0) {
    const { data: memberships } = await supabase
      .from("analytics_app_members")
      .select("app_id, role")
      .eq("user_id", userId)
      .in("app_id", nonOwnedIds);

    for (const row of memberships ?? []) {
      if (isProjectRole(row.role)) {
        memberRoles.set(row.app_id, row.role);
      }
    }
  }

  return apps.map((app) => ({
    ...app,
    role:
      app.owner_id === userId
        ? "owner"
        : (memberRoles.get(app.id) ?? "viewer"),
  }));
}

export async function getUserRoleForApp(
  supabase: SupabaseClient,
  userId: string,
  appId: string,
): Promise<{ exists: boolean; ownerId: string | null; role: ProjectRole | null }> {
  const { data: appRow, error: appErr } = await supabase
    .from("analytics_apps")
    .select("id, owner_id")
    .eq("id", appId)
    .maybeSingle();

  if (appErr) {
    throw new Error(appErr.message);
  }

  if (!appRow) {
    return { exists: false, ownerId: null, role: null };
  }

  if (appRow.owner_id === userId) {
    return { exists: true, ownerId: appRow.owner_id, role: "owner" };
  }

  const { data: memberRow, error: memberErr } = await supabase
    .from("analytics_app_members")
    .select("role")
    .eq("app_id", appId)
    .eq("user_id", userId)
    .maybeSingle();

  if (memberErr) {
    throw new Error(memberErr.message);
  }

  const role = isProjectRole(memberRow?.role) ? memberRow.role : null;
  return { exists: true, ownerId: appRow.owner_id, role };
}
