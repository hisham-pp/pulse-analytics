import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  normalizeReferrerHost,
  parseFiltersFromParams,
  RANGE_MS,
} from "@/lib/analytics-aggregate";
import type {
  AnalyticsEventRow,
  AnalyticsFilters,
  PaginatedEventsResponse,
} from "@/lib/types";

const ALLOWED_PAGE_SIZES = new Set([10, 25, 50, 100]);

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const searchParams = request.nextUrl.searchParams;
  const appId = searchParams.get("appId");
  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  const filters: AnalyticsFilters = parseFiltersFromParams(searchParams);
  const rangeMs = RANGE_MS[filters.range] ?? RANGE_MS["7d"];
  const since = new Date(Date.now() - rangeMs).toISOString();
  const onlyCustom = searchParams.get("onlyCustom") === "true";

  const rawPage = Number(searchParams.get("page") || "1");
  const requestedPage = Number.isFinite(rawPage)
    ? Math.max(1, Math.round(rawPage))
    : 1;

  const rawPageSize = Number(searchParams.get("pageSize") || "25");
  const pageSize = ALLOWED_PAGE_SIZES.has(rawPageSize) ? rawPageSize : 25;

  function createFilteredQuery(options?: { count?: "exact"; head?: boolean }) {
    let q = supabase
      .from("analytics_events")
      .select("*", options)
      .eq("app_id", appId)
      .gte("created_at", since);

    if (filters.country) q = q.eq("country", filters.country);
    if (filters.browser) q = q.eq("browser", filters.browser);
    if (filters.os) q = q.eq("os", filters.os);
    if (filters.device) q = q.eq("device_type", filters.device);
    if (filters.utmSource) q = q.eq("utm_source", filters.utmSource);
    if (filters.path) q = q.eq("path", filters.path);
    if (onlyCustom) {
      q = q.eq("event_type", "custom");
    } else if (filters.eventType) {
      q = q.eq("event_type", filters.eventType);
    }
    if (filters.eventName) q = q.eq("event_name", filters.eventName);
    return q;
  }

  // Referrer filter normalizes host against ev.url, so evaluate it consistently in-memory when present
  if (filters.referrer) {
    const { data, error } = await createFilteredQuery()
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(15000);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const matched = ((data ?? []) as AnalyticsEventRow[]).filter(
      (ev) => normalizeReferrerHost(ev.referrer, ev.url) === filters.referrer,
    );
    const total = matched.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const page = Math.min(requestedPage, totalPages);
    const start = (page - 1) * pageSize;

    return NextResponse.json({
      events: matched.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      totalPages,
    } satisfies PaginatedEventsResponse);
  }

  const from = (requestedPage - 1) * pageSize;
  const to = from + pageSize - 1;

  const { data, count, error } = await createFilteredQuery({ count: "exact" })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, to);

  if (error) {
    if (error.code === "PGRST103") {
      const { count: exactCount, error: countErr } = await createFilteredQuery({
        count: "exact",
        head: true,
      });
      if (countErr) {
        return NextResponse.json({ error: countErr.message }, { status: 500 });
      }
      const total = exactCount ?? 0;
      const totalPages = Math.max(1, Math.ceil(total / pageSize));
      if (total === 0) {
        return NextResponse.json({
          events: [],
          total: 0,
          page: 1,
          pageSize,
          totalPages: 1,
        } satisfies PaginatedEventsResponse);
      }
      const clampedFrom = (totalPages - 1) * pageSize;
      const clampedRes = await createFilteredQuery()
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .range(clampedFrom, clampedFrom + pageSize - 1);

      if (clampedRes.error) {
        return NextResponse.json(
          { error: clampedRes.error.message },
          { status: 500 },
        );
      }

      return NextResponse.json({
        events: (clampedRes.data ?? []) as AnalyticsEventRow[],
        total,
        page: totalPages,
        pageSize,
        totalPages,
      } satisfies PaginatedEventsResponse);
    }

    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return NextResponse.json({
    events: (data ?? []) as AnalyticsEventRow[],
    total,
    page: Math.min(requestedPage, totalPages),
    pageSize,
    totalPages,
  } satisfies PaginatedEventsResponse);
}
