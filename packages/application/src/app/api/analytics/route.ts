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
  const timeZone = request.nextUrl.searchParams.get("tz") || undefined;
  const rangeMs = RANGE_MS[filters.range] ?? RANGE_MS["7d"];
  const since = new Date(Date.now() - rangeMs).toISOString();

  const propsFilter =
    filters.propKey && filters.propValue
      ? { [filters.propKey]: filters.propValue }
      : null;

  // Fetch all events and sessions in the time range (paginate if needed)
  const allEvents: AnalyticsEventRow[] = [];
  const allSessions: AnalyticsSessionRow[] = [];

  // Fetch events with pagination to bypass Supabase limits
  let eventsFrom = 0;
  let hasMoreEvents = true;
  while (hasMoreEvents) {
    const eventsRes = await supabase
      .from("analytics_events")
      .select("*")
      .eq("app_id", appId)
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(eventsFrom, eventsFrom + 9999);

    if (eventsRes.error) {
      return NextResponse.json(
        { error: eventsRes.error.message },
        { status: 500 },
      );
    }

    const events = eventsRes.data || [];
    if (events.length === 0) {
      hasMoreEvents = false;
    } else {
      allEvents.push(...events);
      eventsFrom += events.length;
      // Stop after fetching reasonable amount of data
      if (allEvents.length >= 50000) {
        hasMoreEvents = false;
      }
    }
  }

  // Fetch sessions with pagination
  let sessionsFrom = 0;
  let hasMoreSessions = true;
  while (hasMoreSessions) {
    const sessionsRes = await supabase
      .from("analytics_sessions")
      .select("*")
      .eq("app_id", appId)
      .gte("started_at", since)
      .order("started_at", { ascending: true })
      .range(sessionsFrom, sessionsFrom + 4999);

    if (sessionsRes.error) {
      return NextResponse.json(
        { error: sessionsRes.error.message },
        { status: 500 },
      );
    }

    const sessions = sessionsRes.data || [];
    if (sessions.length === 0) {
      hasMoreSessions = false;
    } else {
      allSessions.push(...sessions);
      sessionsFrom += sessions.length;
      if (allSessions.length >= 15000) {
        hasMoreSessions = false;
      }
    }
  }

  const [retentionRes, transitionsRes, specialEventsRes] = await Promise.all([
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
    supabase
      .from("analytics_special_events")
      .select("event_key, is_goal")
      .eq("app_id", appId),
  ]);

  if (retentionRes.error) {
    return NextResponse.json(
      { error: retentionRes.error.message },
      { status: 500 },
    );
  }

  const retentionPayload = (retentionRes.data ?? {}) as {
    activity?: ActivityPoint[];
    cohorts?: CohortRow[];
  };

  const goalEventKeys = ((specialEventsRes.data ?? []) as Array<{
    event_key: string;
    is_goal: boolean;
  }>)
    .filter((row) => row.is_goal)
    .map((row) => row.event_key);

  const summary = buildDashboardSummary({
    allEvents,
    allSessions,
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
    goalEventKeys,
    timeZone,
  });

  return NextResponse.json(summary);
}
