import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { RANGE_MS } from "@/lib/analytics-aggregate";
import type {
  AnalyticsEventRow,
  AnalyticsSessionRow,
  JourneySession,
  JourneyTimelineResponse,
  TimeRange,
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
  const identity = request.nextUrl.searchParams.get("identity");
  const sessionId = request.nextUrl.searchParams.get("sessionId");
  const rawRange = request.nextUrl.searchParams.get("range") || "30d";

  if (!appId || (!identity && !sessionId)) {
    return NextResponse.json(
      { error: "Missing appId or identity" },
      { status: 400 },
    );
  }

  const range: TimeRange =
    rawRange in RANGE_MS ? (rawRange as TimeRange) : "30d";
  const since = new Date(Date.now() - RANGE_MS[range]).toISOString();

  const dedup = new Map<number, AnalyticsEventRow>();

  if (identity) {
    // Fetch events matching either user_id or visitor_id cleanly
    const [byVisitorRes, byUserRes] = await Promise.all([
      supabase
        .from("analytics_events")
        .select("*")
        .eq("app_id", appId)
        .eq("visitor_id", identity)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(3000),
      supabase
        .from("analytics_events")
        .select("*")
        .eq("app_id", appId)
        .eq("user_id", identity)
        .gte("created_at", since)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .limit(3000),
    ]);

    if (byVisitorRes.error) {
      return NextResponse.json(
        { error: byVisitorRes.error.message },
        { status: 500 },
      );
    }
    if (byUserRes.error) {
      return NextResponse.json(
        { error: byUserRes.error.message },
        { status: 500 },
      );
    }

    for (const row of (byVisitorRes.data ?? []) as AnalyticsEventRow[]) {
      dedup.set(row.id, row);
    }
    for (const row of (byUserRes.data ?? []) as AnalyticsEventRow[]) {
      dedup.set(row.id, row);
    }
  } else if (sessionId) {
    const bySessionRes = await supabase
      .from("analytics_events")
      .select("*")
      .eq("app_id", appId)
      .eq("session_id", sessionId)
      .gte("created_at", since)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .limit(3000);

    if (bySessionRes.error) {
      return NextResponse.json(
        { error: bySessionRes.error.message },
        { status: 500 },
      );
    }

    for (const row of (bySessionRes.data ?? []) as AnalyticsEventRow[]) {
      dedup.set(row.id, row);
    }
  }

  const events = Array.from(dedup.values()).sort((a, b) => {
    const cmp = a.created_at.localeCompare(b.created_at);
    return cmp !== 0 ? cmp : a.id - b.id;
  });

  const resolvedIdentity = identity || sessionId || "";

  if (events.length === 0) {
    return NextResponse.json({
      identity: resolvedIdentity,
      userEmail: null,
      isIdentified: false,
      firstSeen: "",
      lastSeen: "",
      visitorIds: [],
      traits: {},
      summary: {
        totalSessions: 0,
        totalPageviews: 0,
        totalClicks: 0,
        totalFriction: 0,
        totalErrors: 0,
        totalActiveMs: 0,
        totalDurationMs: 0,
        avgScrollDepth: 0,
      },
      sessions: [],
    } satisfies JourneyTimelineResponse);
  }

  const sessionIds = Array.from(new Set(events.map((e) => e.session_id)));
  const { data: sessionRows } = await supabase
    .from("analytics_sessions")
    .select("*")
    .eq("app_id", appId)
    .in("session_id", sessionIds.slice(0, 200));

  const sessionInfoMap = new Map<string, AnalyticsSessionRow>();
  for (const s of (sessionRows ?? []) as AnalyticsSessionRow[]) {
    sessionInfoMap.set(s.session_id, s);
  }

  const eventsBySession = new Map<string, AnalyticsEventRow[]>();
  const visitorIds = new Set<string>();
  let userEmail: string | null = null;
  let isIdentified = false;
  let mergedTraits: Record<string, unknown> = {};
  let totalPageviews = 0;
  let totalClicks = 0;
  let totalFriction = 0;
  let totalErrors = 0;

  for (const ev of events) {
    visitorIds.add(ev.visitor_id);
    if (ev.user_id) isIdentified = true;
    if (ev.user_email) userEmail = ev.user_email;
    if (ev.user_traits && Object.keys(ev.user_traits).length > 0) {
      mergedTraits = { ...mergedTraits, ...ev.user_traits };
    }
    if (ev.event_type === "pageview") totalPageviews += 1;
    if (ev.event_type === "click") totalClicks += 1;
    if (ev.event_type === "rage_click" || ev.event_type === "dead_click") {
      totalFriction += 1;
    }
    if (ev.event_type === "error") totalErrors += 1;

    const list = eventsBySession.get(ev.session_id) ?? [];
    list.push(ev);
    eventsBySession.set(ev.session_id, list);
  }

  const sessions: JourneySession[] = Array.from(eventsBySession.entries())
    .map(([sessionId, sessEvents]) => {
      const base = sessionInfoMap.get(sessionId);
      const first = sessEvents[0];
      const last = sessEvents[sessEvents.length - 1];

      if (base) {
        return { ...base, events: sessEvents };
      }

      const maxScroll = sessEvents.reduce(
        (m, e) => Math.max(m, e.scroll_depth ?? 0),
        0,
      );
      const activeMs = sessEvents.reduce(
        (s, e) =>
          s + (e.event_type === "leave" ? Math.max(0, e.active_ms ?? 0) : 0),
        0,
      );
      const durationMs = Math.max(
        new Date(last.created_at).getTime() -
          new Date(first.created_at).getTime(),
        sessEvents.reduce(
          (s, e) =>
            s +
            (e.event_type === "leave" ? Math.max(0, e.duration_ms ?? 0) : 0),
          0,
        ),
      );

      return {
        app_id: appId,
        session_id: sessionId,
        visitor_id: first.visitor_id,
        user_id: first.user_id,
        user_email: first.user_email,
        started_at: first.created_at,
        ended_at: last.created_at,
        entry_page:
          sessEvents.find((e) => e.event_type === "pageview")?.path ??
          first.path,
        exit_page:
          [...sessEvents]
            .reverse()
            .find((e) => e.event_type === "pageview")?.path ?? last.path,
        page_depth: sessEvents.filter((e) => e.event_type === "pageview")
          .length,
        total_events: sessEvents.length,
        click_count: sessEvents.filter((e) => e.event_type === "click").length,
        friction_count: sessEvents.filter(
          (e) => e.event_type === "rage_click" || e.event_type === "dead_click",
        ).length,
        error_count: sessEvents.filter((e) => e.event_type === "error").length,
        is_bounce:
          sessEvents.filter((e) => e.event_type === "pageview").length <= 1,
        duration_ms: durationMs,
        active_ms: activeMs,
        idle_ms: Math.max(0, durationMs - activeMs),
        max_scroll_depth: maxScroll,
        country: first.country,
        browser: first.browser,
        os: first.os,
        device_type: first.device_type,
        utm_source: first.utm_source,
        utm_medium: first.utm_medium,
        utm_campaign: first.utm_campaign,
        is_returning_visitor: false,
        events: sessEvents,
      };
    })
    .sort((a, b) => b.started_at.localeCompare(a.started_at));

  const totalActiveMs = sessions.reduce(
    (sum, s) => sum + Number(s.active_ms || 0),
    0,
  );
  const totalDurationMs = sessions.reduce(
    (sum, s) => sum + Number(s.duration_ms || 0),
    0,
  );
  const avgScrollDepth =
    sessions.length > 0
      ? Math.round(
          sessions.reduce((sum, s) => sum + (s.max_scroll_depth || 0), 0) /
            sessions.length,
        )
      : 0;

  return NextResponse.json({
    identity: resolvedIdentity,
    userEmail,
    isIdentified,
    firstSeen: events[0].created_at,
    lastSeen: events[events.length - 1].created_at,
    visitorIds: Array.from(visitorIds),
    traits: mergedTraits,
    summary: {
      totalSessions: sessions.length,
      totalPageviews,
      totalClicks,
      totalFriction,
      totalErrors,
      totalActiveMs,
      totalDurationMs,
      avgScrollDepth,
    },
    sessions,
  } satisfies JourneyTimelineResponse);
}
