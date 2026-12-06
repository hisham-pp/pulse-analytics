import type {
  ActivityPoint,
  AnalyticsEventRow,
  AnalyticsFilters,
  AnalyticsSessionRow,
  BreakdownItem,
  ClickBreakdownItem,
  CohortRow,
  CustomEventSummaryItem,
  DashboardSummary,
  ErrorSummaryItem,
  EventTypeBreakdownItem,
  FilterFacets,
  FormSummaryItem,
  FrictionItem,
  HeatmapPoint,
  HourlyActivityPoint,
  OutboundSummaryItem,
  PathTransitionEdge,
  RouteWebVitalsItem,
  ScrollPageItem,
  TimeRange,
  TimeSeriesPoint,
  UserSummaryItem,
  UtmAttributionItem,
  VisitorKindFilter,
  WebVitalSummaryItem,
  WeekdayHourCell,
} from "./types";

export const RANGE_MS: Record<TimeRange, number> = {
  "24h": 24 * 60 * 60 * 1000,
  "7d": 7 * 24 * 60 * 60 * 1000,
  "30d": 30 * 24 * 60 * 60 * 1000,
  "90d": 90 * 24 * 60 * 60 * 1000,
};

export function normalizeReferrerHost(
  referrer: string | null | undefined,
  pageUrl?: string | null,
): string {
  if (!referrer || !referrer.trim()) {
    return "Direct / None";
  }

  try {
    const refHost = new URL(referrer).hostname
      .replace(/^www\./i, "")
      .toLowerCase();
    let pageHost = "";
    if (pageUrl) {
      try {
        pageHost = new URL(pageUrl).hostname
          .replace(/^www\./i, "")
          .toLowerCase();
      } catch {
        pageHost = "";
      }
    }
    if (!refHost || (pageHost && refHost === pageHost)) {
      return "Direct / None";
    }
    return refHost;
  } catch {
    return referrer.trim().replace(/^www\./i, "") || "Direct / None";
  }
}

export function parseFiltersFromParams(
  params: URLSearchParams,
): AnalyticsFilters {
  const rawRange = params.get("range") || "7d";
  const range: TimeRange =
    rawRange in RANGE_MS ? (rawRange as TimeRange) : "7d";
  const rawVisitor = params.get("visitorType") || "all";
  const visitorType: VisitorKindFilter =
    rawVisitor === "new" ||
    rawVisitor === "returning" ||
    rawVisitor === "identified"
      ? rawVisitor
      : "all";

  return {
    range,
    country: params.get("country")?.trim() || "",
    browser: params.get("browser")?.trim() || "",
    os: params.get("os")?.trim() || "",
    device: params.get("device")?.trim() || "",
    path: params.get("path")?.trim() || "",
    referrer: params.get("referrer")?.trim() || "",
    utmSource: params.get("utmSource")?.trim() || "",
    eventType: params.get("eventType")?.trim() || "",
    eventName: params.get("eventName")?.trim() || "",
    visitorType,
    propKey: params.get("propKey")?.trim() || "",
    propValue: params.get("propValue")?.trim() || "",
    search: params.get("search")?.trim() || "",
  };
}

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
  limit = 100,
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

function percentile75(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil(0.75 * sorted.length) - 1,
  );
  return sorted[idx];
}

function rateWebVital(
  metric: "LCP" | "INP" | "CLS" | "TTFB",
  val: number,
): "good" | "needs-improvement" | "poor" {
  switch (metric) {
    case "LCP":
      return val <= 2500 ? "good" : val <= 4000 ? "needs-improvement" : "poor";
    case "INP":
      return val <= 200 ? "good" : val <= 500 ? "needs-improvement" : "poor";
    case "CLS":
      return val <= 0.1 ? "good" : val <= 0.25 ? "needs-improvement" : "poor";
    case "TTFB":
      return val <= 800 ? "good" : val <= 1800 ? "needs-improvement" : "poor";
  }
}

function matchesSearch(ev: AnalyticsEventRow, needleLower: string): boolean {
  const fields = [
    ev.path,
    ev.query,
    ev.title,
    ev.event_type,
    ev.event_name,
    ev.click_text,
    ev.click_selector,
    ev.click_href,
    ev.error_message,
    ev.form_id,
    ev.user_email,
    ev.user_id,
    ev.visitor_id,
    ev.utm_source,
  ];
  for (const field of fields) {
    if (field && field.toLowerCase().includes(needleLower)) return true;
  }
  if (ev.props && Object.keys(ev.props).length > 0) {
    if (JSON.stringify(ev.props).toLowerCase().includes(needleLower)) {
      return true;
    }
  }
  return false;
}

function matchesPropFilter(
  props: Record<string, unknown> | null | undefined,
  propKey: string,
  propValue: string,
): boolean {
  if (!propKey) return true;
  if (!props || typeof props !== "object") return false;
  if (!(propKey in props)) return false;
  if (!propValue) return true;
  const val = props[propKey];
  if (val === undefined || val === null) return false;
  return String(val).toLowerCase() === propValue.toLowerCase();
}

export function extractFacets(events: AnalyticsEventRow[]): FilterFacets {
  const countries = new Set<string>();
  const browsers = new Set<string>();
  const operatingSystems = new Set<string>();
  const devices = new Set<string>();
  const paths = new Set<string>();
  const utmSources = new Set<string>();
  const eventNames = new Set<string>();
  const propKeys = new Set<string>();

  for (const ev of events) {
    if (ev.country) countries.add(ev.country);
    if (ev.browser) browsers.add(ev.browser);
    if (ev.os) operatingSystems.add(ev.os);
    if (ev.device_type) devices.add(ev.device_type);
    if (ev.path) paths.add(ev.path);
    if (ev.utm_source) utmSources.add(ev.utm_source);
    if (ev.event_name) eventNames.add(ev.event_name);
    if (ev.props && typeof ev.props === "object") {
      for (const k of Object.keys(ev.props)) {
        if (propKeys.size < 40) propKeys.add(k);
      }
    }
  }

  return {
    countries: Array.from(countries).sort(),
    browsers: Array.from(browsers).sort(),
    operatingSystems: Array.from(operatingSystems).sort(),
    devices: Array.from(devices).sort(),
    paths: Array.from(paths).sort(),
    utmSources: Array.from(utmSources).sort(),
    eventNames: Array.from(eventNames).sort(),
    propKeys: Array.from(propKeys).sort(),
  };
}

export function filterAnalyticsEvents(
  allEvents: AnalyticsEventRow[],
  allSessions: AnalyticsSessionRow[],
  filters: AnalyticsFilters,
): {
  sessionMap: Map<string, AnalyticsSessionRow>;
  filteredEvents: AnalyticsEventRow[];
  activeSessions: AnalyticsSessionRow[];
} {
  const sessionMap = new Map<string, AnalyticsSessionRow>();
  for (const s of allSessions) {
    sessionMap.set(s.session_id, s);
  }

  const searchLower = filters.search.toLowerCase();

  // Filter sessions first for visitorType / search / path alignment
  const eligibleSessionIds = new Set<string>();
  const filteredSessions: AnalyticsSessionRow[] = [];

  for (const s of allSessions) {
    if (filters.country && (s.country || "Unknown") !== filters.country) {
      continue;
    }
    if (filters.browser && (s.browser || "Unknown") !== filters.browser) {
      continue;
    }
    if (filters.os && (s.os || "Unknown") !== filters.os) continue;
    if (filters.device && (s.device_type || "desktop") !== filters.device) {
      continue;
    }
    if (filters.utmSource && (s.utm_source || "") !== filters.utmSource) {
      continue;
    }
    if (filters.visitorType === "new" && s.is_returning_visitor) continue;
    if (filters.visitorType === "returning" && !s.is_returning_visitor) {
      continue;
    }
    if (filters.visitorType === "identified" && !s.user_id) continue;

    eligibleSessionIds.add(s.session_id);
    filteredSessions.push(s);
  }

  const filteredEvents = allEvents.filter((ev) => {
    if (
      (filters.visitorType !== "all" ||
        filters.country ||
        filters.browser ||
        filters.os ||
        filters.device ||
        filters.utmSource) &&
      sessionMap.has(ev.session_id) &&
      !eligibleSessionIds.has(ev.session_id)
    ) {
      // Fall back to direct event field matching if session wasn't matched due to visitorType
      if (filters.visitorType !== "all") return false;
    }
    if (filters.country && (ev.country || "Unknown") !== filters.country) {
      return false;
    }
    if (filters.browser && (ev.browser || "Unknown") !== filters.browser) {
      return false;
    }
    if (filters.os && (ev.os || "Unknown") !== filters.os) return false;
    if (filters.device && (ev.device_type || "desktop") !== filters.device) {
      return false;
    }
    if (filters.path && ev.path !== filters.path) return false;
    if (
      filters.referrer &&
      normalizeReferrerHost(ev.referrer, ev.url) !== filters.referrer
    ) {
      return false;
    }
    if (filters.utmSource && (ev.utm_source || "") !== filters.utmSource) {
      return false;
    }
    if (filters.eventType && ev.event_type !== filters.eventType) return false;
    if (filters.eventName && (ev.event_name || "") !== filters.eventName) {
      return false;
    }
    if (filters.visitorType === "identified" && !ev.user_id) return false;
    if (!matchesPropFilter(ev.props, filters.propKey, filters.propValue)) {
      return false;
    }
    if (searchLower && !matchesSearch(ev, searchLower)) return false;
    return true;
  });

  // Restrict sessions to sessions that have at least one filtered event when path/referrer/eventType/prop/search is set
  const hasEventLevelFilter = Boolean(
    filters.path ||
      filters.referrer ||
      filters.eventType ||
      filters.eventName ||
      filters.propKey ||
      filters.search,
  );
  const matchingSessionIds = new Set(filteredEvents.map((e) => e.session_id));
  const activeSessions = hasEventLevelFilter
    ? filteredSessions.filter((s) => matchingSessionIds.has(s.session_id))
    : filteredSessions;

  return { sessionMap, filteredEvents, activeSessions };
}

export function resolveTimeZone(raw?: string | null): string {
  if (!raw || !raw.trim()) return "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: raw.trim() });
    return raw.trim();
  } catch {
    return "UTC";
  }
}

function extractDateParts(
  formatter: Intl.DateTimeFormat,
  date: Date,
): { year: string; month: string; day: string; hour: string; weekday: string } {
  let year = "1970";
  let month = "01";
  let day = "01";
  let hour = "00";
  let weekday = "Sun";
  for (const part of formatter.formatToParts(date)) {
    if (part.type === "year") year = part.value;
    else if (part.type === "month") month = part.value;
    else if (part.type === "day") day = part.value;
    else if (part.type === "hour") hour = part.value === "24" ? "00" : part.value;
    else if (part.type === "weekday") weekday = part.value;
  }
  return { year, month, day, hour, weekday };
}

const WEEKDAY_ORDER = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function buildDashboardSummary({
  allEvents,
  allSessions,
  filters,
  activitySeries,
  cohorts,
  pathTransitions,
  goalEventKeys = [],
  timeZone,
}: {
  allEvents: AnalyticsEventRow[];
  allSessions: AnalyticsSessionRow[];
  filters: AnalyticsFilters;
  activitySeries: ActivityPoint[];
  cohorts: CohortRow[];
  pathTransitions: PathTransitionEdge[];
  goalEventKeys?: string[];
  timeZone?: string;
}): DashboardSummary {
  const facets = extractFacets(allEvents);
  const { sessionMap, filteredEvents, activeSessions } = filterAnalyticsEvents(
    allEvents,
    allSessions,
    filters,
  );

  const visitors = new Set<string>();
  const sessions = new Set<string>();
  const identified = new Set<string>();
  let totalPageviews = 0;
  let totalClicks = 0;
  let rageClickCount = 0;
  let deadClickCount = 0;
  let errorCount = 0;
  let leaveDurationSum = 0;
  let leaveActiveSum = 0;
  let leaveCount = 0;

  const pageMap = new Map<string, { count: number; visitors: Set<string> }>();
  const entryPageMap = new Map<
    string,
    { count: number; visitors: Set<string> }
  >();
  const exitPageMap = new Map<
    string,
    { count: number; visitors: Set<string> }
  >();
  const countryMap = new Map<
    string,
    { count: number; visitors: Set<string> }
  >();
  const browserMap = new Map<
    string,
    { count: number; visitors: Set<string> }
  >();
  const osMap = new Map<string, { count: number; visitors: Set<string> }>();
  const deviceMap = new Map<string, { count: number; visitors: Set<string> }>();
  const referrerMap = new Map<
    string,
    { count: number; visitors: Set<string> }
  >();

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

  const frictionMap = new Map<
    string,
    {
      signal: "rage_click" | "dead_click";
      selector: string;
      tag: string;
      text: string;
      path: string;
      count: number;
      visitors: Set<string>;
      lastSeen: string;
    }
  >();

  const heatmapBuckets = new Map<
    string,
    {
      path: string;
      deviceType: string;
      xPct: number;
      yPct: number;
      count: number;
      rageCount: number;
      deadCount: number;
      elements: Map<string, { count: number; tag: string; text: string; selector: string }>;
    }
  >();

  const scrollPageMap = new Map<
    string,
    {
      pageviews: number;
      s25: Set<string>;
      s50: Set<string>;
      s75: Set<string>;
      s100: Set<string>;
      maxScrolls: number[];
      activeMsList: number[];
      totalMsList: number[];
    }
  >();

  const vitalGlobalMap = new Map<"LCP" | "INP" | "CLS" | "TTFB", number[]>([
    ["LCP", []],
    ["INP", []],
    ["CLS", []],
    ["TTFB", []],
  ]);

  const routeVitalMap = new Map<
    string,
    {
      LCP: number[];
      INP: number[];
      CLS: number[];
      TTFB: number[];
      samples: number;
    }
  >();

  const errorMap = new Map<
    string,
    {
      name: string;
      message: string;
      path: string;
      count: number;
      visitors: Set<string>;
      lastSeen: string;
      stack: string | null;
    }
  >();

  const formMap = new Map<
    string,
    { formId: string; path: string; submits: number; abandons: number }
  >();

  const outboundMap = new Map<
    string,
    {
      kind: "outbound" | "download";
      href: string;
      text: string;
      path: string;
      count: number;
      visitors: Set<string>;
    }
  >();

  const customMap = new Map<
    string,
    {
      eventName: string;
      count: number;
      visitors: Set<string>;
      sessions: Set<string>;
      propKeys: Set<string>;
      paths: Map<string, number>;
      sampleProps: Record<string, unknown>;
      lastSeen: string;
    }
  >();
  const customVisitorSet = new Set<string>();
  const goalKeySet = new Set<string>(goalEventKeys);
  const goalSessionSet = new Set<string>();
  let totalCustomEvents = 0;

  const userMap = new Map<
    string,
    {
      identity: string;
      visitorIds: Set<string>;
      isIdentified: boolean;
      userEmail: string | null;
      country: string | null;
      browser: string | null;
      os: string | null;
      deviceType: string | null;
      isReturning: boolean;
      pageviews: number;
      clicks: number;
      frictionCount: number;
      errorCount: number;
      sessions: Set<string>;
      totalActiveMs: number;
      maxScrollDepth: number;
      lastSeen: string;
    }
  >();

  const tsMap = new Map<
    string,
    {
      label: string;
      pageviews: number;
      visitors: Set<string>;
      clicks: number;
      errors: number;
      customEvents: number;
    }
  >();

  const hourly = filters.range === "24h";
  const resolvedTz = resolveTimeZone(timeZone);
  const partsFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: resolvedTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    weekday: "short",
    hourCycle: "h23",
  });

  const hourlyBuckets = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, "0")}:00`,
    pageviews: 0,
    clicks: 0,
    events: 0,
    visitors: new Set<string>(),
  }));
  const punchcardGrid = Array.from({ length: 7 }, (_, dayIndex) =>
    Array.from({ length: 24 }, (__, hour) => ({
      dayIndex,
      dayLabel: WEEKDAY_ORDER[dayIndex],
      hour,
      events: 0,
      pageviews: 0,
    })),
  );
  const eventTypeMap = new Map<
    string,
    { count: number; visitors: Set<string> }
  >();
  const dayLabelFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: resolvedTz,
    month: "short",
    day: "numeric",
  });

  const getBucketInfo = (date: Date): { key: string; label: string } => {
    const { year, month, day, hour } = extractDateParts(partsFormatter, date);
    if (hourly) {
      return {
        key: `${year}-${month}-${day}T${hour}`,
        label: `${hour}:00`,
      };
    }
    return {
      key: `${year}-${month}-${day}`,
      label: dayLabelFormatter.format(date),
    };
  };

  // Pre-seed continuous zero-filled buckets across the full selected range
  const nowMs = Date.now();
  const bucketOrder: string[] = [];
  if (hourly) {
    for (let i = 23; i >= 0; i -= 1) {
      const slot = new Date(nowMs - i * 60 * 60 * 1000);
      const { key, label } = getBucketInfo(slot);
      if (!tsMap.has(key)) {
        bucketOrder.push(key);
        tsMap.set(key, {
          label,
          pageviews: 0,
          visitors: new Set(),
          clicks: 0,
          errors: 0,
          customEvents: 0,
        });
      }
    }
  } else {
    const rangeDays =
      filters.range === "7d" ? 7 : filters.range === "30d" ? 30 : 90;
    for (let i = rangeDays; i >= 0; i -= 1) {
      const slot = new Date(nowMs - i * 24 * 60 * 60 * 1000);
      const { key, label } = getBucketInfo(slot);
      if (!tsMap.has(key)) {
        bucketOrder.push(key);
        tsMap.set(key, {
          label,
          pageviews: 0,
          visitors: new Set(),
          clicks: 0,
          errors: 0,
          customEvents: 0,
        });
      }
    }
  }

  const ensureScrollEntry = (path: string) => {
    let entry = scrollPageMap.get(path);
    if (!entry) {
      entry = {
        pageviews: 0,
        s25: new Set(),
        s50: new Set(),
        s75: new Set(),
        s100: new Set(),
        maxScrolls: [],
        activeMsList: [],
        totalMsList: [],
      };
      scrollPageMap.set(path, entry);
    }
    return entry;
  };

  const firstBucketKey = bucketOrder[0];
  const lastBucketKey = bucketOrder[bucketOrder.length - 1];

  for (const ev of filteredEvents) {
    visitors.add(ev.visitor_id);
    sessions.add(ev.session_id);
    if (ev.user_id) identified.add(ev.user_id);

    const evTypeEntry = eventTypeMap.get(ev.event_type) ?? {
      count: 0,
      visitors: new Set<string>(),
    };
    evTypeEntry.count += 1;
    evTypeEntry.visitors.add(ev.visitor_id);
    eventTypeMap.set(ev.event_type, evTypeEntry);

    const evDate = new Date(ev.created_at);
    const evParts = extractDateParts(partsFormatter, evDate);
    const evHour = Math.min(23, Math.max(0, Number.parseInt(evParts.hour, 10) || 0));
    const evDayIndex = Math.max(
      0,
      WEEKDAY_ORDER.indexOf(evParts.weekday as (typeof WEEKDAY_ORDER)[number]),
    );
    const hb = hourlyBuckets[evHour];
    hb.events += 1;
    hb.visitors.add(ev.visitor_id);
    if (ev.event_type === "pageview") hb.pageviews += 1;
    else if (ev.event_type === "click") hb.clicks += 1;

    const pc = punchcardGrid[evDayIndex][evHour];
    pc.events += 1;
    if (ev.event_type === "pageview") pc.pageviews += 1;

    const { key: bucketKey } = getBucketInfo(evDate);
    let tsEntry = tsMap.get(bucketKey);
    if (!tsEntry && firstBucketKey && lastBucketKey) {
      const fallbackKey =
        evDate.getTime() >= nowMs ? lastBucketKey : firstBucketKey;
      tsEntry = tsMap.get(fallbackKey);
    }
    if (!tsEntry) continue;
    tsEntry.visitors.add(ev.visitor_id);

    if (ev.event_type === "pageview") {
      totalPageviews += 1;
      tsEntry.pageviews += 1;
      addToBreakdown(pageMap, ev.path, ev.visitor_id, "/");
      addToBreakdown(countryMap, ev.country, ev.visitor_id, "Unknown");
      addToBreakdown(browserMap, ev.browser, ev.visitor_id, "Unknown");
      addToBreakdown(osMap, ev.os, ev.visitor_id, "Unknown");
      addToBreakdown(deviceMap, ev.device_type, ev.visitor_id, "desktop");
      ensureScrollEntry(ev.path).pageviews += 1;

      addToBreakdown(
        referrerMap,
        normalizeReferrerHost(ev.referrer, ev.url),
        ev.visitor_id,
        "Direct / None",
      );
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
    } else if (
      ev.event_type === "rage_click" ||
      ev.event_type === "dead_click"
    ) {
      if (ev.event_type === "rage_click") rageClickCount += 1;
      else deadClickCount += 1;
      const selector = ev.click_selector || ev.click_tag || "unknown";
      const key = `${ev.event_type}::${ev.path}::${selector}`;
      let fEntry = frictionMap.get(key);
      if (!fEntry) {
        fEntry = {
          signal: ev.event_type,
          selector,
          tag: ev.click_tag || "el",
          text: ev.click_text || "(no text)",
          path: ev.path,
          count: 0,
          visitors: new Set(),
          lastSeen: ev.created_at,
        };
        frictionMap.set(key, fEntry);
      }
      fEntry.count += 1;
      fEntry.visitors.add(ev.visitor_id);
      if (ev.created_at > fEntry.lastSeen) fEntry.lastSeen = ev.created_at;
    } else if (ev.event_type === "leave") {
      const dur =
        ev.duration_ms && ev.duration_ms > 0
          ? Math.min(ev.duration_ms, 30 * 60 * 1000)
          : 0;
      const act =
        ev.active_ms && ev.active_ms > 0
          ? Math.min(ev.active_ms, 30 * 60 * 1000)
          : 0;
      if (dur > 0 || act > 0) {
        leaveDurationSum += dur;
        leaveActiveSum += act;
        leaveCount += 1;
      }
      const sp = ensureScrollEntry(ev.path);
      if (ev.scroll_depth !== null && ev.scroll_depth !== undefined) {
        sp.maxScrolls.push(ev.scroll_depth);
        if (ev.scroll_depth >= 25) sp.s25.add(ev.session_id);
        if (ev.scroll_depth >= 50) sp.s50.add(ev.session_id);
        if (ev.scroll_depth >= 75) sp.s75.add(ev.session_id);
        if (ev.scroll_depth >= 100) sp.s100.add(ev.session_id);
      }
      if (act > 0) sp.activeMsList.push(act);
      if (dur > 0) sp.totalMsList.push(dur);
    } else if (ev.event_type === "scroll" && ev.scroll_depth !== null) {
      const sp = ensureScrollEntry(ev.path);
      if (ev.scroll_depth >= 25) sp.s25.add(ev.session_id);
      if (ev.scroll_depth >= 50) sp.s50.add(ev.session_id);
      if (ev.scroll_depth >= 75) sp.s75.add(ev.session_id);
      if (ev.scroll_depth >= 100) sp.s100.add(ev.session_id);
    } else if (
      ev.event_type === "web_vital" &&
      ev.metric_name &&
      ev.metric_value !== null
    ) {
      const metric = ev.metric_name as "LCP" | "INP" | "CLS" | "TTFB";
      if (vitalGlobalMap.has(metric)) {
        const val = Number(ev.metric_value);
        vitalGlobalMap.get(metric)!.push(val);
        let rv = routeVitalMap.get(ev.path);
        if (!rv) {
          rv = { LCP: [], INP: [], CLS: [], TTFB: [], samples: 0 };
          routeVitalMap.set(ev.path, rv);
        }
        rv[metric].push(val);
        rv.samples += 1;
      }
    } else if (ev.event_type === "error") {
      errorCount += 1;
      tsEntry.errors += 1;
      const name = ev.event_name || "Error";
      const message = ev.error_message || "Unknown error";
      const key = `${name}::${message}::${ev.path}`;
      let errEntry = errorMap.get(key);
      if (!errEntry) {
        errEntry = {
          name,
          message,
          path: ev.path,
          count: 0,
          visitors: new Set(),
          lastSeen: ev.created_at,
          stack: ev.error_stack,
        };
        errorMap.set(key, errEntry);
      }
      errEntry.count += 1;
      errEntry.visitors.add(ev.visitor_id);
      if (ev.created_at > errEntry.lastSeen) errEntry.lastSeen = ev.created_at;
    } else if (
      ev.event_type === "form_submit" ||
      ev.event_type === "form_abandon"
    ) {
      const formId = ev.form_id || ev.event_name || "form";
      const key = `${ev.path}::${formId}`;
      let fEntry = formMap.get(key);
      if (!fEntry) {
        fEntry = { formId, path: ev.path, submits: 0, abandons: 0 };
        formMap.set(key, fEntry);
      }
      if (ev.event_type === "form_submit") fEntry.submits += 1;
      else fEntry.abandons += 1;
    } else if (
      ev.event_type === "outbound" ||
      ev.event_type === "download"
    ) {
      const href = ev.click_href || ev.event_name || "";
      const key = `${ev.event_type}::${href}::${ev.path}`;
      let oEntry = outboundMap.get(key);
      if (!oEntry) {
        oEntry = {
          kind: ev.event_type,
          href,
          text: ev.click_text || ev.event_name || href,
          path: ev.path,
          count: 0,
          visitors: new Set(),
        };
        outboundMap.set(key, oEntry);
      }
      oEntry.count += 1;
      oEntry.visitors.add(ev.visitor_id);
    } else if (ev.event_type === "custom" && ev.event_name) {
      totalCustomEvents += 1;
      tsEntry.customEvents += 1;
      customVisitorSet.add(ev.visitor_id);
      if (goalKeySet.has(ev.event_name)) {
        goalSessionSet.add(ev.session_id);
      }
      let cEntry = customMap.get(ev.event_name);
      if (!cEntry) {
        cEntry = {
          eventName: ev.event_name,
          count: 0,
          visitors: new Set(),
          sessions: new Set(),
          propKeys: new Set(),
          paths: new Map(),
          sampleProps: ev.props || {},
          lastSeen: ev.created_at,
        };
        customMap.set(ev.event_name, cEntry);
      }
      cEntry.count += 1;
      cEntry.visitors.add(ev.visitor_id);
      cEntry.sessions.add(ev.session_id);
      cEntry.paths.set(ev.path, (cEntry.paths.get(ev.path) ?? 0) + 1);
      if (ev.props && typeof ev.props === "object") {
        for (const k of Object.keys(ev.props)) {
          if (cEntry.propKeys.size < 30) cEntry.propKeys.add(k);
        }
      }
      if (ev.created_at > cEntry.lastSeen) {
        cEntry.lastSeen = ev.created_at;
        if (ev.props && Object.keys(ev.props).length > 0) {
          cEntry.sampleProps = ev.props;
        }
      }
    }

    // Heatmap spatial buckets (4% grid) for click, rage_click, dead_click
    if (
      (ev.event_type === "click" ||
        ev.event_type === "rage_click" ||
        ev.event_type === "dead_click") &&
      ev.click_x_pct !== null &&
      ev.click_y_pct !== null
    ) {
      const bx = Math.min(96, Math.max(0, Math.floor(Number(ev.click_x_pct) / 4) * 4));
      const by = Math.min(96, Math.max(0, Math.floor(Number(ev.click_y_pct) / 4) * 4));
      const dev = ev.device_type || "desktop";
      const hKey = `${ev.path}::${dev}::${bx}::${by}`;
      let hb = heatmapBuckets.get(hKey);
      if (!hb) {
        hb = {
          path: ev.path,
          deviceType: dev,
          xPct: bx + 2,
          yPct: by + 2,
          count: 0,
          rageCount: 0,
          deadCount: 0,
          elements: new Map(),
        };
        heatmapBuckets.set(hKey, hb);
      }
      if (ev.event_type === "click") hb.count += 1;
      if (ev.event_type === "rage_click") hb.rageCount += 1;
      if (ev.event_type === "dead_click") hb.deadCount += 1;

      const elKey = `${ev.click_selector || ""}::${ev.click_text || ""}`;
      const prevEl = hb.elements.get(elKey);
      if (prevEl) {
        prevEl.count += 1;
      } else {
        hb.elements.set(elKey, {
          count: 1,
          tag: ev.click_tag || "el",
          text: ev.click_text || "(no text)",
          selector: ev.click_selector || ev.click_tag || "unknown",
        });
      }
    }

    // User summary roll-up
    const userKey = ev.user_id || ev.visitor_id;
    let userEntry = userMap.get(userKey);
    if (!userEntry) {
      const sess = sessionMap.get(ev.session_id);
      userEntry = {
        identity: userKey,
        visitorIds: new Set([ev.visitor_id]),
        isIdentified: Boolean(ev.user_id),
        userEmail: ev.user_email,
        country: ev.country,
        browser: ev.browser,
        os: ev.os,
        deviceType: ev.device_type,
        isReturning: Boolean(sess?.is_returning_visitor),
        pageviews: 0,
        clicks: 0,
        frictionCount: 0,
        errorCount: 0,
        sessions: new Set(),
        totalActiveMs: 0,
        maxScrollDepth: 0,
        lastSeen: ev.created_at,
      };
      userMap.set(userKey, userEntry);
    }
    userEntry.visitorIds.add(ev.visitor_id);
    if (ev.event_type === "pageview") userEntry.pageviews += 1;
    if (ev.event_type === "click") userEntry.clicks += 1;
    if (ev.event_type === "rage_click" || ev.event_type === "dead_click") {
      userEntry.frictionCount += 1;
    }
    if (ev.event_type === "error") userEntry.errorCount += 1;
    if (ev.event_type === "leave" && ev.active_ms && ev.active_ms > 0) {
      userEntry.totalActiveMs += Math.min(ev.active_ms, 30 * 60 * 1000);
    }
    if (
      ev.scroll_depth !== null &&
      ev.scroll_depth !== undefined &&
      ev.scroll_depth > userEntry.maxScrollDepth
    ) {
      userEntry.maxScrollDepth = ev.scroll_depth;
    }
    userEntry.sessions.add(ev.session_id);
    if (sessionMap.get(ev.session_id)?.is_returning_visitor) {
      userEntry.isReturning = true;
    }
    if (!userEntry.userEmail && ev.user_email) {
      userEntry.userEmail = ev.user_email;
    }
    if (ev.created_at > userEntry.lastSeen) userEntry.lastSeen = ev.created_at;
  }

  // Session metrics (entry/exit, bounce rate, depth, new vs returning, UTM attribution)
  let bounceCount = 0;
  let sessionDepthSum = 0;
  let sessionDurSum = 0;
  let sessionActiveSum = 0;
  let sessionIdleSum = 0;
  const newVisitorSet = new Set<string>();
  const returningVisitorSet = new Set<string>();
  const utmMap = new Map<
    string,
    {
      source: string;
      medium: string;
      campaign: string;
      sessions: number;
      visitors: Set<string>;
      bounces: number;
      depthSum: number;
    }
  >();

  for (const s of activeSessions) {
    if (s.is_bounce) bounceCount += 1;
    sessionDepthSum += s.page_depth;
    sessionDurSum += Number(s.duration_ms || 0);
    sessionActiveSum += Number(s.active_ms || 0);
    sessionIdleSum += Number(s.idle_ms || 0);

    addToBreakdown(entryPageMap, s.entry_page, s.visitor_id, "/");
    addToBreakdown(exitPageMap, s.exit_page, s.visitor_id, "/");

    if (s.is_returning_visitor) returningVisitorSet.add(s.visitor_id);
    else newVisitorSet.add(s.visitor_id);

    const src = s.utm_source || "(direct)";
    const med = s.utm_medium || "(none)";
    const cmp = s.utm_campaign || "(none)";
    const uKey = `${src}::${med}::${cmp}`;
    let uEntry = utmMap.get(uKey);
    if (!uEntry) {
      uEntry = {
        source: src,
        medium: med,
        campaign: cmp,
        sessions: 0,
        visitors: new Set(),
        bounces: 0,
        depthSum: 0,
      };
      utmMap.set(uKey, uEntry);
    }
    uEntry.sessions += 1;
    uEntry.visitors.add(s.visitor_id);
    if (s.is_bounce) uEntry.bounces += 1;
    uEntry.depthSum += s.page_depth;
  }

  const sessionCount = activeSessions.length || sessions.size;
  const bounceRate =
    activeSessions.length > 0
      ? Number(((bounceCount / activeSessions.length) * 100).toFixed(1))
      : 0;
  const avgSessionDepth =
    activeSessions.length > 0
      ? Number((sessionDepthSum / activeSessions.length).toFixed(2))
      : 0;

  const avgDurationMs =
    leaveCount > 0
      ? Math.round(leaveDurationSum / leaveCount)
      : activeSessions.length > 0
        ? Math.round(sessionDurSum / activeSessions.length)
        : 0;
  const avgActiveMs =
    leaveCount > 0
      ? Math.round(leaveActiveSum / leaveCount)
      : activeSessions.length > 0
        ? Math.round(sessionActiveSum / activeSessions.length)
        : 0;
  const avgIdleMs =
    activeSessions.length > 0
      ? Math.round(sessionIdleSum / activeSessions.length)
      : Math.max(0, avgDurationMs - avgActiveMs);

  const timeseries: TimeSeriesPoint[] = bucketOrder.map((key) => {
    const val = tsMap.get(key)!;
    return {
      bucket: val.label,
      pageviews: val.pageviews,
      visitors: val.visitors.size,
      clicks: val.clicks,
      errors: val.errors,
      customEvents: val.customEvents,
    };
  });

  const heatmapPoints: HeatmapPoint[] = Array.from(heatmapBuckets.values())
    .map((hb) => {
      let top = { count: 0, tag: "el", text: "", selector: "" };
      for (const el of hb.elements.values()) {
        if (el.count > top.count) top = el;
      }
      return {
        path: hb.path,
        deviceType: hb.deviceType,
        xPct: hb.xPct,
        yPct: hb.yPct,
        count: hb.count + hb.rageCount + hb.deadCount,
        rageCount: hb.rageCount,
        deadCount: hb.deadCount,
        topTag: top.tag,
        topText: top.text,
        topSelector: top.selector,
      };
    })
    .sort((a, b) => b.count - a.count)
    .slice(0, 1500);

  const scrollByPage: ScrollPageItem[] = Array.from(scrollPageMap.entries())
    .filter(([, v]) => v.pageviews > 0)
    .map(([path, v]) => ({
      path,
      pageviews: v.pageviews,
      reach25: v.s25.size,
      reach50: v.s50.size,
      reach75: v.s75.size,
      reach100: v.s100.size,
      avgMaxScroll:
        v.maxScrolls.length > 0
          ? Math.round(
              v.maxScrolls.reduce((a, b) => a + b, 0) / v.maxScrolls.length,
            )
          : 0,
      avgActiveMs:
        v.activeMsList.length > 0
          ? Math.round(
              v.activeMsList.reduce((a, b) => a + b, 0) / v.activeMsList.length,
            )
          : 0,
      avgTotalMs:
        v.totalMsList.length > 0
          ? Math.round(
              v.totalMsList.reduce((a, b) => a + b, 0) / v.totalMsList.length,
            )
          : 0,
    }))
    .sort((a, b) => b.pageviews - a.pageviews)
    .slice(0, 25);

  const webVitals: WebVitalSummaryItem[] = (
    ["LCP", "INP", "CLS", "TTFB"] as const
  )
    .map((metric) => {
      const vals = vitalGlobalMap.get(metric) ?? [];
      const p75 = percentile75(vals);
      return {
        metric,
        p75: metric === "CLS" ? Number(p75.toFixed(3)) : Math.round(p75),
        rating: vals.length > 0 ? rateWebVital(metric, p75) : "good",
        samples: vals.length,
      };
    })
    .filter((m) => m.samples > 0);

  const routeWebVitals: RouteWebVitalsItem[] = Array.from(
    routeVitalMap.entries(),
  )
    .map(([path, v]) => ({
      path,
      lcpP75: v.LCP.length ? Math.round(percentile75(v.LCP)) : null,
      inpP75: v.INP.length ? Math.round(percentile75(v.INP)) : null,
      clsP75: v.CLS.length
        ? Number(percentile75(v.CLS).toFixed(3))
        : null,
      ttfbP75: v.TTFB.length ? Math.round(percentile75(v.TTFB)) : null,
      samples: v.samples,
    }))
    .sort((a, b) => b.samples - a.samples)
    .slice(0, 25);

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
    .slice(0, 500);

  const frictionItems: FrictionItem[] = Array.from(frictionMap.values())
    .map((f) => ({
      signal: f.signal,
      selector: f.selector,
      tag: f.tag,
      text: f.text,
      path: f.path,
      count: f.count,
      uniqueVisitors: f.visitors.size,
      lastSeen: f.lastSeen,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 500);

  const errors: ErrorSummaryItem[] = Array.from(errorMap.values())
    .map((e) => ({
      name: e.name,
      message: e.message,
      path: e.path,
      count: e.count,
      uniqueVisitors: e.visitors.size,
      lastSeen: e.lastSeen,
      stack: e.stack,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);

  const forms: FormSummaryItem[] = Array.from(formMap.values())
    .map((f) => {
      const total = f.submits + f.abandons;
      return {
        formId: f.formId,
        path: f.path,
        submits: f.submits,
        abandons: f.abandons,
        completionRate:
          total > 0 ? Number(((f.submits / total) * 100).toFixed(1)) : 0,
      };
    })
    .sort((a, b) => b.submits + b.abandons - (a.submits + a.abandons))
    .slice(0, 25);

  const outboundAndDownloads: OutboundSummaryItem[] = Array.from(
    outboundMap.values(),
  )
    .map((o) => ({
      kind: o.kind,
      href: o.href,
      text: o.text,
      path: o.path,
      count: o.count,
      uniqueVisitors: o.visitors.size,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 30);

  const customEvents: CustomEventSummaryItem[] = Array.from(
    customMap.values(),
  )
    .map((c) => ({
      eventName: c.eventName,
      count: c.count,
      uniqueVisitors: c.visitors.size,
      sessions: c.sessions.size,
      sampleProps: c.sampleProps,
      propKeys: Array.from(c.propKeys).sort(),
      topPaths: Array.from(c.paths.entries())
        .map(([path, count]) => ({ path, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5),
      lastSeen: c.lastSeen,
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 100);

  const goalConversionSessions = goalSessionSet.size;
  const goalConversionRate =
    sessionCount > 0
      ? Number(((goalConversionSessions / sessionCount) * 100).toFixed(1))
      : 0;

  const utmAttribution: UtmAttributionItem[] = Array.from(utmMap.values())
    .map((u) => ({
      source: u.source,
      medium: u.medium,
      campaign: u.campaign,
      sessions: u.sessions,
      visitors: u.visitors.size,
      bounceRate:
        u.sessions > 0
          ? Number(((u.bounces / u.sessions) * 100).toFixed(1))
          : 0,
      avgDepth:
        u.sessions > 0
          ? Number((u.depthSum / u.sessions).toFixed(2))
          : 0,
    }))
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, 100);

  const users: UserSummaryItem[] = Array.from(userMap.values())
    .map((u) => ({
      identity: u.identity,
      visitorIds: Array.from(u.visitorIds),
      isIdentified: u.isIdentified,
      userEmail: u.userEmail,
      country: u.country,
      browser: u.browser,
      os: u.os,
      deviceType: u.deviceType,
      isReturning: u.isReturning,
      pageviews: u.pageviews,
      clicks: u.clicks,
      frictionCount: u.frictionCount,
      errorCount: u.errorCount,
      sessions: u.sessions.size,
      totalActiveMs: u.totalActiveMs,
      maxScrollDepth: u.maxScrollDepth,
      lastSeen: u.lastSeen,
    }))
    .sort((a, b) => b.lastSeen.localeCompare(a.lastSeen))
    .slice(0, 1000);

  const hourlyActivity: HourlyActivityPoint[] = hourlyBuckets.map((hb) => ({
    hour: hb.hour,
    label: hb.label,
    pageviews: hb.pageviews,
    clicks: hb.clicks,
    events: hb.events,
    visitors: hb.visitors.size,
  }));

  const weekdayHourHeatmap: WeekdayHourCell[] = punchcardGrid.flat();

  const eventTypeBreakdown: EventTypeBreakdownItem[] = Array.from(
    eventTypeMap.entries(),
  )
    .map(([eventType, entry]) => ({
      eventType,
      count: entry.count,
      uniqueVisitors: entry.visitors.size,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalPageviews,
    uniqueVisitors: visitors.size,
    totalSessions: sessionCount,
    totalClicks,
    identifiedUsers: identified.size,
    avgDurationMs,
    avgActiveMs,
    avgIdleMs,
    bounceRate,
    avgSessionDepth,
    newVisitors: newVisitorSet.size,
    returningVisitors: returningVisitorSet.size,
    rageClickCount,
    deadClickCount,
    errorCount,
    timeseries,
    hourlyActivity,
    weekdayHourHeatmap,
    eventTypeBreakdown,
    topPages: finalizeBreakdown(pageMap),
    entryPages: finalizeBreakdown(entryPageMap),
    exitPages: finalizeBreakdown(exitPageMap),
    topClicks,
    countries: finalizeBreakdown(countryMap),
    browsers: finalizeBreakdown(browserMap),
    operatingSystems: finalizeBreakdown(osMap),
    devices: finalizeBreakdown(deviceMap),
    referrers: finalizeBreakdown(referrerMap),
    utmAttribution,
    activitySeries,
    cohorts,
    pathTransitions,
    scrollByPage,
    frictionItems,
    heatmapPoints,
    webVitals,
    routeWebVitals,
    errors,
    forms,
    outboundAndDownloads,
    customEvents,
    totalCustomEvents,
    uniqueCustomVisitors: customVisitorSet.size,
    goalConversionSessions,
    goalConversionRate,
    users,
    recentEvents: filteredEvents.slice(0, 100),
    facets,
  };
}
