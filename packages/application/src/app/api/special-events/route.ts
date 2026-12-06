import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getUserRoleForApp } from "@/lib/supabase/apps";
import { canEditProject } from "@/lib/project-roles";
import {
  DEFAULT_SPECIAL_EVENT_COLOR,
  DEFAULT_SPECIAL_EVENT_ICON,
  isValidHexColor,
  isValidIconifyId,
  normalizeSpecialEventKey,
  sanitizeExpectedPropsList,
} from "@/lib/special-events";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appId = request.nextUrl.searchParams.get("appId");
  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("analytics_special_events")
    .select("*")
    .eq("app_id", appId)
    .order("is_goal", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ specialEvents: data ?? [] });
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
    eventKey?: string;
    name?: string;
    description?: string | null;
    icon?: string;
    color?: string;
    category?: string;
    isGoal?: boolean;
    expectedProps?: string[];
  };

  const appId = body.appId?.trim();
  const name = body.name?.trim().slice(0, 120);
  const eventKey = normalizeSpecialEventKey(body.eventKey || name || "");

  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }
  if (!name) {
    return NextResponse.json(
      { error: "Display name is required" },
      { status: 400 },
    );
  }
  if (!eventKey) {
    return NextResponse.json(
      { error: "Valid Event ID / Key is required (letters, numbers, _, -, .)" },
      { status: 400 },
    );
  }

  // Confirm app exists and user has edit permission (owner, admin, or editor)
  const access = await getUserRoleForApp(supabase, user.id, appId);
  if (!access.exists) {
    return NextResponse.json({ error: "App not found" }, { status: 404 });
  }
  if (!canEditProject(access.role)) {
    return NextResponse.json(
      { error: "Viewers have read-only access and cannot create special events." },
      { status: 403 },
    );
  }

  const icon =
    body.icon && isValidIconifyId(body.icon)
      ? body.icon.trim().slice(0, 120)
      : DEFAULT_SPECIAL_EVENT_ICON;

  const color =
    body.color && isValidHexColor(body.color)
      ? body.color.trim().toLowerCase()
      : DEFAULT_SPECIAL_EVENT_COLOR;

  const category =
    body.category?.trim().slice(0, 60) || "custom";

  const description =
    typeof body.description === "string" && body.description.trim()
      ? body.description.trim().slice(0, 500)
      : null;

  const expectedProps = sanitizeExpectedPropsList(body.expectedProps);

  const { data, error } = await supabase
    .from("analytics_special_events")
    .insert({
      app_id: appId,
      event_key: eventKey,
      name,
      description,
      icon,
      color,
      category,
      is_goal: Boolean(body.isGoal),
      expected_props: expectedProps,
    })
    .select()
    .single();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        {
          error: `Event ID "${eventKey}" is already configured for this project.`,
        },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ specialEvent: data }, { status: 201 });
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
    appId?: string;
    eventKey?: string;
    name?: string;
    description?: string | null;
    icon?: string;
    color?: string;
    category?: string;
    isGoal?: boolean;
    expectedProps?: string[];
  };

  if (!body.id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};

  if (typeof body.name === "string") {
    const trimmed = body.name.trim().slice(0, 120);
    if (!trimmed) {
      return NextResponse.json(
        { error: "Display name cannot be empty" },
        { status: 400 },
      );
    }
    updates.name = trimmed;
  }

  if (typeof body.eventKey === "string") {
    const normalized = normalizeSpecialEventKey(body.eventKey);
    if (!normalized) {
      return NextResponse.json(
        { error: "Event ID / Key cannot be empty" },
        { status: 400 },
      );
    }
    updates.event_key = normalized;
  }

  if (body.description !== undefined) {
    updates.description =
      typeof body.description === "string" && body.description.trim()
        ? body.description.trim().slice(0, 500)
        : null;
  }

  if (typeof body.icon === "string") {
    if (!isValidIconifyId(body.icon)) {
      return NextResponse.json(
        { error: "Icon must be a valid Iconify ID (prefix:name)" },
        { status: 400 },
      );
    }
    updates.icon = body.icon.trim().slice(0, 120);
  }

  if (typeof body.color === "string") {
    if (!isValidHexColor(body.color)) {
      return NextResponse.json(
        { error: "Color must be a 6-digit hex value (e.g. #6366f1)" },
        { status: 400 },
      );
    }
    updates.color = body.color.trim().toLowerCase();
  }

  if (typeof body.category === "string" && body.category.trim()) {
    updates.category = body.category.trim().slice(0, 60);
  }

  if (typeof body.isGoal === "boolean") {
    updates.is_goal = body.isGoal;
  }

  if (Array.isArray(body.expectedProps)) {
    updates.expected_props = sanitizeExpectedPropsList(body.expectedProps);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields to update" },
      { status: 400 },
    );
  }

  const { data: existingEvent, error: existingErr } = await supabase
    .from("analytics_special_events")
    .select("id, app_id")
    .eq("id", body.id)
    .maybeSingle();

  if (existingErr) {
    return NextResponse.json({ error: existingErr.message }, { status: 500 });
  }
  if (!existingEvent) {
    return NextResponse.json(
      { error: "Special event not found" },
      { status: 404 },
    );
  }

  const access = await getUserRoleForApp(supabase, user.id, existingEvent.app_id);
  if (!canEditProject(access.role)) {
    return NextResponse.json(
      { error: "Viewers have read-only access and cannot update special events." },
      { status: 403 },
    );
  }

  let query = supabase
    .from("analytics_special_events")
    .update(updates)
    .eq("id", body.id);

  if (body.appId) {
    query = query.eq("app_id", body.appId);
  }

  const { data, error } = await query.select().maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Another special event with this Event ID already exists." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (!data) {
    return NextResponse.json(
      { error: "Special event not found" },
      { status: 404 },
    );
  }

  return NextResponse.json({ specialEvent: data });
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

  const { data: existingEvent, error: existingErr } = await supabase
    .from("analytics_special_events")
    .select("id, app_id")
    .eq("id", id)
    .maybeSingle();

  if (existingErr) {
    return NextResponse.json({ error: existingErr.message }, { status: 500 });
  }
  if (!existingEvent) {
    return NextResponse.json(
      { error: "Special event not found" },
      { status: 404 },
    );
  }

  const access = await getUserRoleForApp(supabase, user.id, existingEvent.app_id);
  if (!canEditProject(access.role)) {
    return NextResponse.json(
      { error: "Viewers have read-only access and cannot delete special events." },
      { status: 403 },
    );
  }

  const { error } = await supabase
    .from("analytics_special_events")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
