import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { attachRolesToApps, getUserRoleForApp } from "@/lib/supabase/apps";
import { canDeleteProject, canEditProject } from "@/lib/project-roles";
import type { AnalyticsApp } from "@/lib/types";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("analytics_apps")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const apps = await attachRolesToApps(
    supabase,
    user.id,
    (data ?? []) as AnalyticsApp[],
  );

  return NextResponse.json({ apps });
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
    name?: string;
    slug?: string;
    allowedOrigins?: string[];
  };

  const name = body.name?.trim();
  const slug = body.slug
    ?.trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-");

  if (!name || !slug) {
    return NextResponse.json(
      { error: "App name and slug are required" },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("analytics_apps")
    .insert({
      owner_id: user.id,
      name,
      slug,
      allowed_origins: Array.isArray(body.allowedOrigins)
        ? body.allowedOrigins.map((s) => s.trim()).filter(Boolean)
        : [],
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ app: { ...data, role: "owner" } }, { status: 201 });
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
    id?: string;
    name?: string;
    allowedOrigins?: string[];
  };

  if (!body.id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const access = await getUserRoleForApp(supabase, user.id, body.id);
  if (!access.exists) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (!canEditProject(access.role)) {
    return NextResponse.json(
      { error: "Only owners, admins, and editors can update project settings." },
      { status: 403 },
    );
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.name === "string" && body.name.trim()) {
    updates.name = body.name.trim();
  }
  if (Array.isArray(body.allowedOrigins)) {
    updates.allowed_origins = body.allowedOrigins
      .map((s) => s.trim())
      .filter(Boolean);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields to update" },
      { status: 400 },
    );
  }

  const { data, error } = await supabase
    .from("analytics_apps")
    .update(updates)
    .eq("id", body.id)
    .select()
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!data) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json({ app: { ...data, role: access.role ?? "owner" } });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const id = request.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const access = await getUserRoleForApp(supabase, user.id, id);
  if (!access.exists) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }
  if (!canDeleteProject(access.role)) {
    return NextResponse.json(
      { error: "Only the project owner can delete this project." },
      { status: 403 },
    );
  }

  const { error } = await supabase.from("analytics_apps").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
