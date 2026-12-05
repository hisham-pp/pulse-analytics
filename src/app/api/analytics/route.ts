import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type {
  AnalyticsEventRow,
  BreakdownItem,
  ClickBreakdownItem,
  DashboardSummary,
  TimeSeriesPoint,
  UserSummaryItem,
} from "@/lib/types";

const RANGE_MS: Record<string, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  "90d": 90 * 24 * 60 * 60 * 1000,
};

function addToBreakdown(
  map: Map<string, { count: number; visitors: Set<string> }>,
  rawLabel: string | null | undefined,
  visitorId: string,
  fallback = "Unknown",
) {
  const label = rawLabel && rawLabel.trim() ? rawLabel.trim() : fallback;
  let entry = map.get(label);
  if (!entry) {
    entry = { count: 0, visitors: new Set() };
    map.set(label, entry);
  }
  entry.count += 1;
  entry.visitors.add(visitorId);
}

function finalizeBreakdown(
  map: Map<string, { count: number; visitors: Set<string> }>,
  limit = 15,
): BreakdownItem[] {
  return Array.from(map.entries())
    .map(([label, val]) => ({
      label,
      count: val.count,
      uniqueVisitors: val.visitors.size,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appId = request.nextUrl.searchParams.get("appId");
  const range = request.nextUrl.searchParams.get("range") || "7d";

  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  const rangeMs = RANGE_MS[range] ?? RANGE_MS["7d"];
  const since = new Date(Date.now() - rangeMs).toISOString();

  const { data: events, error } = await supabase
    .from("analytics_events")
    .select("*")
    .eq("app_id", appId)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(10000);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = (events ?? []) as AnalyticsEventRow[];

  const visitors = new Set<string>();
  const sessions = new Set<string>();
  const identified = new Set<string>();
  let totalPageviews = 0;
  let totalClicks = 0;
  let durationSum = 0;
  let durationCount = 0;

  const pageMap = new Map<string, { count: number; visitors: Set<string> }>();
  const countryMap = new Map<string, { count: number; visitors: Set<string> }>();
  const browserMap = new Map<string, { count: number; visitors: Set<string> }>();
  const osMap = new Map<string, { count: number; visitors: Set<string> }>();
  const deviceMap = new Map<string, { count: number; visitors: Set<string> }>();
  const referrerMap = new Map<string, { count: number; visitors: Set<string> }>();

  const clickMap = new Map<
    string,
    {
      selector: string;
      tag: string;
      text: string;
      path: string;
      href: string | null;
      count: number;
      visitors: Set<string>;
    }
  >();

  const userMap = new Map<
    string,
    {
      identity: string;
      isIdentified: boolean;
      userEmail: string | null;
      country: string | null;
      browser: string | null;
      os: string | null;
      deviceType: string | null;
      pageviews: number;
      clicks: number;
      sessions: Set<string>;
      lastSeen: string;
    }
  >();

  const tsMap = new Map<
    string,
    { pageviews: number; visitors: Set<string>; clicks: number }
  >();

  const hourly = range === "24h";

  for (const ev of rows) {
    visitors.add(ev.visitor_id);
    sessions.add(ev.session_id);
    if (ev.user_id) {
      identified.add(ev.user_id);
    }

    const bucket = hourly
      ? ev.created_at.slice(0, 13) + ":00"
      : ev.created_at.slice(0, 10);
    let tsEntry = tsMap.get(bucket);
    if (!tsEntry) {
      tsEntry = { pageviews: 0, visitors: new Set(), clicks: 0 };
      tsMap.set(bucket, tsEntry);
    }
    tsEntry.visitors.add(ev.visitor_id);

    if (ev.event_type === "pageview") {
      totalPageviews += 1;
      tsEntry.pageviews += 1;
      addToBreakdown(pageMap, ev.path, ev.visitor_id, "/");
      addToBreakdown(countryMap, ev.country, ev.visitor_id, "Unknown");
      addToBreakdown(browserMap, ev.browser, ev.visitor_id, "Unknown");
      addToBreakdown(osMap, ev.os, ev.visitor_id, "Unknown");
      addToBreakdown(deviceMap, ev.device_type, ev.visitor_id, "desktop");
      if (ev.referrer) {
        try {
          const host = new URL(ev.referrer).hostname || ev.referrer;
          addToBreakdown(referrerMap, host, ev.visitor_id, "Direct");
        } catch {
          addToBreakdown(referrerMap, ev.referrer, ev.visitor_id, "Direct");
        }
      } else {
        addToBreakdown(referrerMap, "Direct / None", ev.visitor_id, "Direct / None");
      }
    } else if (ev.event_type === "click") {
      totalClicks += 1;
      tsEntry.clicks += 1;
      const selector = ev.click_selector || ev.click_tag || "unknown";
      const key = `${ev.path}::${selector}::${ev.click_text || ""}`;
      let clickEntry = clickMap.get(key);
      if (!clickEntry) {
        clickEntry = {
          selector,
          tag: ev.click_tag || "el",
          text: ev.click_text || "(no text)",
          path: ev.path,
          href: ev.click_href,
          count: 0,
          visitors: new Set(),
        };
        clickMap.set(key, clickEntry);
      }
      clickEntry.count += 1;
      clickEntry.visitors.add(ev.visitor_id);
    } else if (ev.event_type === "leave" && ev.duration_ms && ev.duration_ms > 0) {
      durationSum += Math.min(ev.duration_ms, 30 * 60 * 1000);
      durationCount += 1;
    }

    const userKey = ev.user_id || ev.visitor_id;
    let userEntry = userMap.get(userKey);
    if (!userEntry) {
      userEntry = {
        identity: userKey,
        isIdentified: Boolean(ev.user_id),
        userEmail: ev.user_email,
        country: ev.country,
        browser: ev.browser,
        os: ev.os,
        deviceType: ev.device_type,
        pageviews: 0,
        clicks: 0,
        sessions: new Set(),
        lastSeen: ev.created_at,
      };
      userMap.set(userKey, userEntry);
    }
    if (ev.event_type === "pageview") userEntry.pageviews += 1;
    if (ev.event_type === "click") userEntry.clicks += 1;
    userEntry.sessions.add(ev.session_id);
    if (!userEntry.userEmail && ev.user_email) userEntry.userEmail = ev.user_email;
  }

  const timeseries: TimeSeriesPoint[] = Array.from(tsMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, val]) => ({
      bucket,
      pageviews: val.pageviews,
      visitors: val.visitors.size,
      clicks: val.clicks,
    }));

  const topClicks: ClickBreakdownItem[] = Array.from(clickMap.values())
    .map((c) => ({
      selector: c.selector,
      tag: c.tag,
      text: c.text,
      path: c.path,
      href: c.href,
      count: c.count,
      uniqueVisitors: c.visitors.size,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 25);

  const users: UserSummaryItem[] = Array.from(userMap.values())
    .map((u) => ({
      identity: u.identity,
      isIdentified: u.isIdentified,
      userEmail: u.userEmail,
      country: u.country,
      browser: u.browser,
      os: u.os,
      deviceType: u.deviceType,
      pageviews: u.pageviews,
      clicks: u.clicks,
      sessions: u.sessions.size,
      lastSeen: u.lastSeen,
    }))
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 50);

  const summary: DashboardSummary = {
    totalPageviews,
    uniqueVisitors: visitors.size,
    totalSessions: sessions.size,
    totalClicks,
    identifiedUsers: identified.size,
    avgDurationMs: durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
    timeseries,
    topPages: finalizeBreakdown(pageMap),
    topClicks,
    countries: finalizeBreakdown(countryMap),
    browsers: finalizeBreakdown(browserMap),
    operatingSystems: finalizeBreakdown(osMap),
    devices: finalizeBreakdown(deviceMap),
    referrers: finalizeBreakdown(referrerMap),
    users,
    recentEvents: rows.slice(0, 50),
  };

  return NextResponse.json(summary);
}
