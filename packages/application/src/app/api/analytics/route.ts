import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  buildDashboardSummary,
  parseFiltersFromParams,
  RANGE_MS,
} from "@/lib/analytics-aggregate";
import type {
  ActivityPoint,
  AnalyticsEventRow,
  AnalyticsSessionRow,
  CohortRow,
  PathTransitionEdge,
} from "@/lib/types";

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

  const filters = parseFiltersFromParams(request.nextUrl.searchParams);
  const rangeMs = RANGE_MS[filters.range] ?? RANGE_MS["7d"];
  const since = new Date(Date.now() - rangeMs).toISOString();

  const propsFilter =
    filters.propKey && filters.propValue
      ? { [filters.propKey]: filters.propValue }
      : null;

  const [eventsRes, sessionsRes, retentionRes, transitionsRes] =
    await Promise.all([
      supabase
        .from("analytics_events")
        .select("*")
        .eq("app_id", appId)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(15000),
      supabase
        .from("analytics_sessions")
        .select("*")
        .eq("app_id", appId)
        .gte("started_at", since)
        .order("started_at", { ascending: false })
        .limit(5000),
      supabase.rpc("get_analytics_retention", {
        p_app_id: appId,
        p_since: since,
        p_country: filters.country || null,
        p_browser: filters.browser || null,
        p_os: filters.os || null,
        p_device: filters.device || null,
        p_utm_source: filters.utmSource || null,
        p_path: filters.path || null,
        p_props_filter: propsFilter,
      }),
      supabase.rpc("get_analytics_path_transitions", {
        p_app_id: appId,
        p_since: since,
        p_country: filters.country || null,
        p_browser: filters.browser || null,
        p_os: filters.os || null,
        p_device: filters.device || null,
        p_utm_source: filters.utmSource || null,
        p_props_filter: propsFilter,
      }),
    ]);

  if (eventsRes.error) {
    return NextResponse.json(
      { error: eventsRes.error.message },
      { status: 500 },
    );
  }
  if (sessionsRes.error) {
    return NextResponse.json(
      { error: sessionsRes.error.message },
      { status: 500 },
    );
  }

  const retentionPayload = (retentionRes.data ?? {}) as {
    activity?: ActivityPoint[];
    cohorts?: CohortRow[];
  };

  const summary = buildDashboardSummary({
    allEvents: (eventsRes.data ?? []) as AnalyticsEventRow[],
    allSessions: (sessionsRes.data ?? []) as AnalyticsSessionRow[],
    filters,
    activitySeries: Array.isArray(retentionPayload.activity)
      ? retentionPayload.activity
      : [],
    cohorts: Array.isArray(retentionPayload.cohorts)
      ? retentionPayload.cohorts
      : [],
    pathTransitions: Array.isArray(transitionsRes.data)
      ? (transitionsRes.data as PathTransitionEdge[])
      : [],
  });

  return NextResponse.json(summary);
}
