"use client";

import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { FilterState } from "@/components/GlobalFilters";
import type { TimeRange } from "@/lib/types";
import { useGetAnalyticsSummaryQuery } from "@/store/services/analyticsApi";

export type { TimeRange };

const VALID_RANGES: ReadonlySet<string> = new Set(["24h", "7d", "30d", "90d"]);

export function useDashboardContext() {
  const searchParams = useSearchParams();

  const selectedAppId = searchParams.get("appId") || "";
  const rawRange = searchParams.get("range") || "7d";
  const range: TimeRange = VALID_RANGES.has(rawRange)
    ? (rawRange as TimeRange)
    : "7d";

  const country = searchParams.get("country");
  const browser = searchParams.get("browser");
  const device = searchParams.get("device");
  const utmSource = searchParams.get("utmSource");
  const path = searchParams.get("path");

  const filters = useMemo<FilterState>(
    () => ({
      country,
      browser,
      device,
      utmSource,
      path,
    }),
    [country, browser, device, utmSource, path],
  );

  return {
    selectedAppId,
    range,
    filters,
  };
}

export function useDashboardSummary(pollingInterval = 10000) {
  const { selectedAppId, range, filters } = useDashboardContext();

  const query = useGetAnalyticsSummaryQuery(
    {
      appId: selectedAppId,
      range,
      country: filters.country,
      browser: filters.browser,
      device: filters.device,
      utmSource: filters.utmSource,
      path: filters.path,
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
    ...query,
  };
}
