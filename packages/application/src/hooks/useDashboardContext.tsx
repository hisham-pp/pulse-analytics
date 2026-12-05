"use client";

import { useSearchParams } from "next/navigation";
import type { FilterState } from "@/components/GlobalFilters";

export type TimeRange = "24h" | "7d" | "30d" | "90d";

export function useDashboardContext() {
  const searchParams = useSearchParams();

  const selectedAppId = searchParams.get("appId") || "";
  const range = (searchParams.get("range") as TimeRange) || "7d";
  
  const filters: FilterState = {
    country: searchParams.get("country"),
    browser: searchParams.get("browser"),
    device: searchParams.get("device"),
    utmSource: searchParams.get("utmSource"),
    path: searchParams.get("path"),
  };

  return {
    selectedAppId,
    range,
    filters,
  };
}
