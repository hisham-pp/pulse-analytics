"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { FilterState } from "@/components/GlobalFilters";
import type { TimeRange } from "@/lib/types";
import { useGetAnalyticsSummaryQuery } from "@/store/services/analyticsApi";

export type { TimeRange };

const VALID_RANGES: ReadonlySet<string> = new Set(["24h", "7d", "30d", "90d"]);

export function useDashboardContext() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const selectedAppId = searchParams.get("appId") || "";
  const rawRange = searchParams.get("range") || "7d";
  const range: TimeRange = VALID_RANGES.has(rawRange)
    ? (rawRange as TimeRange)
    : "7d";

  const country = searchParams.get("country");
  const browser = searchParams.get("browser");
  const os = searchParams.get("os");
  const device = searchParams.get("device");
  const utmSource = searchParams.get("utmSource");
  const path = searchParams.get("path");
  const referrer = searchParams.get("referrer");
  const eventName = searchParams.get("eventName");
  const eventType = searchParams.get("eventType");

  const filters = useMemo<FilterState>(
    () => ({
      country,
      browser,
      os,
      device,
      utmSource,
      path,
      referrer,
      eventName,
      eventType,
    }),
    [country, browser, os, device, utmSource, path, referrer, eventName, eventType],
  );

  const toggleFilter = useCallback(
    (key: keyof FilterState, value: string) => {
      const current = window.location.search.replace(/^\?/, "");
      const params = new URLSearchParams(current);
      if (params.get(key) === value) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
      const next = params.toString();
      if (next !== current) {
        const nextUrl = next ? `${pathname}?${next}` : pathname;
        window.history.replaceState(null, "", nextUrl);
      }
    },
    [pathname],
  );

  return {
    selectedAppId,
    range,
    filters,
    toggleFilter,
  };
}

export function useDashboardSummary(pollingInterval = 10000) {
  const { selectedAppId, range, filters, toggleFilter } = useDashboardContext();

  const query = useGetAnalyticsSummaryQuery(
    {
      appId: selectedAppId,
      range,
      country: filters.country,
      browser: filters.browser,
      os: filters.os,
      device: filters.device,
      utmSource: filters.utmSource,
      path: filters.path,
      referrer: filters.referrer,
      eventName: filters.eventName,
      eventType: filters.eventType,
    },
    {
      skip: !selectedAppId,
      pollingInterval,
      skipPollingIfUnfocused: true,
    },
  );

  return {
    selectedAppId,
    range,
    filters,
    toggleFilter,
    ...query,
  };
}
