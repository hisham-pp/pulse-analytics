import { NextRequest, NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getUserRoleForApp } from "@/lib/supabase/apps";
import {
  canManageProjectMembers,
  isInvitableProjectRole,
  isProjectRole,
} from "@/lib/project-roles";
import type {
  ProjectMemberItem,
  ProjectMembersResponse,
  ProjectRole,
} from "@/lib/types";

interface MemberRow {
  id: string;
  app_id: string;
  user_id: string;
  role: ProjectRole;
  invited_by: string | null;
  created_at: string;
  updated_at: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function findAuthUserByEmail(
  email: string,
): Promise<User | null> {
  const admin = createAdminClient();
  const normalized = email.trim().toLowerCase();
  let page = 1;
  const perPage = 1000;

  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw new Error(error.message);
    }

    const match = data.users.find(
      (u) => u.email?.trim().toLowerCase() === normalized,
    );
    if (match) {
      return match;
    }

    if (!data.nextPage || data.users.length < perPage) {
      return null;
    }
    page = data.nextPage;
  }
}

async function resolveEmailsByUserIds(
  userIds: string[],
): Promise<Map<string, string>> {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  const emailMap = new Map<string, string>();
  if (uniqueIds.length === 0) return emailMap;

  const admin = createAdminClient();
  const results = await Promise.all(
    uniqueIds.map(async (uid) => {
      const { data, error } = await admin.auth.admin.getUserById(uid);
      if (error || !data.user) {
        return [uid, null] as const;
      }
      return [uid, data.user.email ?? null] as const;
    }),
  );

  for (const [uid, email] of results) {
    if (email) {
      emailMap.set(uid, email);
    }
  }

  return emailMap;
}

function toMemberItem(
  row: MemberRow,
  emailMap: Map<string, string>,
): ProjectMemberItem {
  return {
    id: row.id,
    appId: row.app_id,
    userId: row.user_id,
    email: emailMap.get(row.user_id) ?? "Unknown user",
    role: isProjectRole(row.role) ? row.role : "viewer",
    invitedBy: row.invited_by,
    invitedByEmail: row.invited_by
      ? (emailMap.get(row.invited_by) ?? null)
      : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isOwner: false,
  };
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appId = request.nextUrl.searchParams.get("appId")?.trim();
  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  const { data: appRow, error: appErr } = await supabase
    .from("analytics_apps")
    .select("id, owner_id, created_at")
    .eq("id", appId)
    .maybeSingle();

  if (appErr) {
    return NextResponse.json({ error: appErr.message }, { status: 500 });
  }
  if (!appRow) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const { data: memberRows, error: membersErr } = await supabase
    .from("analytics_app_members")
    .select("*")
    .eq("app_id", appId)
    .order("created_at", { ascending: true });

  if (membersErr) {
    return NextResponse.json({ error: membersErr.message }, { status: 500 });
  }

  const rows = (memberRows ?? []) as MemberRow[];
  const ownMembership = rows.find((m) => m.user_id === user.id);
  const currentUserRole: ProjectRole =
    appRow.owner_id === user.id
      ? "owner"
      : ownMembership && isProjectRole(ownMembership.role)
        ? ownMembership.role
        : "viewer";

  const userIdsToResolve = [
    appRow.owner_id,
    ...rows.map((r) => r.user_id),
    ...rows.map((r) => r.invited_by).filter((id): id is string => Boolean(id)),
  ];

  const emailMap = await resolveEmailsByUserIds(userIdsToResolve);

  const ownerItem: ProjectMemberItem = {
    id: `owner:${appRow.owner_id}`,
    appId: appRow.id,
    userId: appRow.owner_id,
    email: emailMap.get(appRow.owner_id) ?? "Project Owner",
    role: "owner",
    invitedBy: null,
    invitedByEmail: null,
    createdAt: appRow.created_at,
    updatedAt: appRow.created_at,
    isOwner: true,
  };

  const members: ProjectMemberItem[] = [
    ownerItem,
    ...rows.map((row) => toMemberItem(row, emailMap)),
  ];

  return NextResponse.json({
    appId: appRow.id,
    currentUserId: user.id,
    currentUserRole,
    members,
  } satisfies ProjectMembersResponse);
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    appId?: string;
    email?: string;
    role?: string;
  };

  const appId = body.appId?.trim();
  const email = body.email?.trim().toLowerCase() ?? "";
  const role = body.role;

  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  if (!email || !EMAIL_PATTERN.test(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (!isInvitableProjectRole(role)) {
    return NextResponse.json(
      { error: "Role must be admin, editor, or viewer." },
      { status: 400 },
    );
  }

  const access = await getUserRoleForApp(supabase, user.id, appId);
  if (!access.exists) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (!canManageProjectMembers(access.role)) {
    return NextResponse.json(
      { error: "Only project owners and admins can invite users." },
      { status: 403 },
    );
  }

  let targetUser: User | null = null;
  try {
    targetUser = await findAuthUserByEmail(email);
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to look up user account",
      },
      { status: 500 },
    );
  }

  if (!targetUser) {
    return NextResponse.json(
      {
        error: `No Pulse Analytics account found for ${email}. Ask them to create an account on the sign-in page first, then add them here.`,
      },
      { status: 404 },
    );
  }

  if (targetUser.id === access.ownerId) {
    return NextResponse.json(
      { error: `${email} is already the project owner.` },
      { status: 400 },
    );
  }

  const { data: existingMember, error: existingErr } = await supabase
    .from("analytics_app_members")
    .select("id, role")
    .eq("app_id", appId)
    .eq("user_id", targetUser.id)
    .maybeSingle();

  if (existingErr) {
    return NextResponse.json({ error: existingErr.message }, { status: 500 });
  }

  if (existingMember) {
    return NextResponse.json(
      {
        error: `${email} already has ${existingMember.role} access to this project. Use the role selector below to update their role.`,
      },
      { status: 409 },
    );
  }

  const { data: inserted, error: insertErr } = await supabase
    .from("analytics_app_members")
    .insert({
      app_id: appId,
      user_id: targetUser.id,
      role,
      invited_by: user.id,
    })
    .select()
    .single();

  if (insertErr) {
    if (insertErr.code === "23505") {
      return NextResponse.json(
        { error: `${email} is already a member of this project.` },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: insertErr.message }, { status: 400 });
  }

  const emailMap = new Map<string, string>([
    [targetUser.id, targetUser.email ?? email],
    ...(user.email ? [[user.id, user.email] as const] : []),
  ]);

  return NextResponse.json(
    { member: toMemberItem(inserted as MemberRow, emailMap) },
    { status: 201 },
  );
}

export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    appId?: string;
    memberId?: string;
    role?: string;
  };

  const appId = body.appId?.trim();
  const memberId = body.memberId?.trim();
  const role = body.role;

  if (!appId || !memberId) {
    return NextResponse.json(
      { error: "Missing appId or memberId" },
      { status: 400 },
    );
  }

  if (!isInvitableProjectRole(role)) {
    return NextResponse.json(
      { error: "Role must be admin, editor, or viewer." },
      { status: 400 },
    );
  }

  const access = await getUserRoleForApp(supabase, user.id, appId);
  if (!access.exists) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (!canManageProjectMembers(access.role)) {
    return NextResponse.json(
      { error: "Only project owners and admins can change member roles." },
      { status: 403 },
    );
  }

  const { data: updated, error: updateErr } = await supabase
    .from("analytics_app_members")
    .update({ role })
    .eq("id", memberId)
    .eq("app_id", appId)
    .select()
    .maybeSingle();

  if (updateErr) {
    return NextResponse.json({ error: updateErr.message }, { status: 400 });
  }
  if (!updated) {
    return NextResponse.json(
      { error: "Project member not found" },
      { status: 404 },
    );
  }

  const row = updated as MemberRow;
  const emailMap = await resolveEmailsByUserIds(
    [row.user_id, row.invited_by].filter((id): id is string => Boolean(id)),
  );

  return NextResponse.json({ member: toMemberItem(row, emailMap) });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appId = request.nextUrl.searchParams.get("appId")?.trim();
  const memberId = request.nextUrl.searchParams.get("memberId")?.trim();

  if (!appId || !memberId) {
    return NextResponse.json(
      { error: "Missing appId or memberId" },
      { status: 400 },
    );
  }

  const access = await getUserRoleForApp(supabase, user.id, appId);
  if (!access.exists) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  const { data: targetMember, error: targetErr } = await supabase
    .from("analytics_app_members")
    .select("id, app_id, user_id")
    .eq("id", memberId)
    .eq("app_id", appId)
    .maybeSingle();

  if (targetErr) {
    return NextResponse.json({ error: targetErr.message }, { status: 500 });
  }
  if (!targetMember) {
    return NextResponse.json(
      { error: "Project member not found" },
      { status: 404 },
    );
  }

  const isLeavingSelf = targetMember.user_id === user.id;
  if (!canManageProjectMembers(access.role) && !isLeavingSelf) {
    return NextResponse.json(
      { error: "Only project owners and admins can remove other members." },
      { status: 403 },
    );
  }

  const { error: deleteErr } = await supabase
    .from("analytics_app_members")
    .delete()
    .eq("id", memberId)
    .eq("app_id", appId);

  if (deleteErr) {
    return NextResponse.json({ error: deleteErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, leftProject: isLeavingSelf });
}
