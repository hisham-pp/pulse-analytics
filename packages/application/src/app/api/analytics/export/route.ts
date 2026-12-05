import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  filterAnalyticsEvents,
  parseFiltersFromParams,
  RANGE_MS,
} from "@/lib/analytics-aggregate";
import type { AnalyticsEventRow, AnalyticsSessionRow } from "@/lib/types";

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return "";
  let str =
    typeof value === "object" ? JSON.stringify(value) : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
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
  const format = request.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";

  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  const filters = parseFiltersFromParams(request.nextUrl.searchParams);
  const rangeMs = RANGE_MS[filters.range] ?? RANGE_MS["7d"];
  const since = new Date(Date.now() - rangeMs).toISOString();

  const [eventsRes, sessionsRes] = await Promise.all([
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
      .select("session_id,is_returning_visitor,user_id,country,browser,os,device_type,utm_source")
      .eq("app_id", appId)
      .gte("started_at", since)
      .limit(5000),
  ]);

  if (eventsRes.error) {
    return NextResponse.json({ error: eventsRes.error.message }, { status: 500 });
  }

  const { filteredEvents } = filterAnalyticsEvents(
    (eventsRes.data ?? []) as AnalyticsEventRow[],
    (sessionsRes.data ?? []) as AnalyticsSessionRow[],
    filters,
  );

  const stamp = new Date().toISOString().slice(0, 10);

  if (format === "json") {
    return new NextResponse(JSON.stringify(filteredEvents, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="pulse-events-${filters.range}-${stamp}.json"`,
      },
    });
  }

  const columns: (keyof AnalyticsEventRow)[] = [
    "id",
    "created_at",
    "event_type",
    "event_name",
    "path",
    "query",
    "title",
    "visitor_id",
    "session_id",
    "user_id",
    "user_email",
    "country",
    "region",
    "city",
    "browser",
    "os",
    "device_type",
    "click_tag",
    "click_text",
    "click_selector",
    "click_href",
    "click_x_pct",
    "click_y_pct",
    "duration_ms",
    "active_ms",
    "scroll_depth",
    "metric_name",
    "metric_value",
    "metric_rating",
    "error_message",
    "form_id",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "props",
    "query_params",
  ];

  const headerLine = columns.join(",");
  const lines = filteredEvents.map((row) =>
    columns.map((col) => escapeCsvCell(row[col])).join(","),
  );
  const csv = [headerLine, ...lines].join("\r\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pulse-events-${filters.range}-${stamp}.csv"`,
    },
  });
}
