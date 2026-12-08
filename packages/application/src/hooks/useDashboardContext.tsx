"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { FilterState } from "@/components/GlobalFilters";
import type { TimeRange } from "@/lib/types";
import { useGetAnalyticsSummaryQuery } from "@/store/services/analyticsApi";

export type { TimeRange };

const VALID_RANGES: ReadonlySet<string> = new Set(["24h", "7d", "30d", "90d"]);
const SELECTED_APP_STORAGE_KEY = "pulse_selected_app_id";
const storageListeners = new Set<() => void>();

function subscribeSavedAppId(listener: () => void): () => void {
  storageListeners.add(listener);
  if (typeof window === "undefined") {
    return () => {
      storageListeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === SELECTED_APP_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    storageListeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

function getSavedAppIdSnapshot(): string {
  try {
    return window.localStorage.getItem(SELECTED_APP_STORAGE_KEY) || "";
  } catch {
    return "";
  }
}

function getSavedAppIdServerSnapshot(): string | undefined {
  return undefined;
}

export function saveSelectedAppId(appId: string): void {
  if (typeof window === "undefined") return;
  if (getSavedAppIdSnapshot() === appId) return;
  try {
    if (appId) {
      window.localStorage.setItem(SELECTED_APP_STORAGE_KEY, appId);
    } else {
      window.localStorage.removeItem(SELECTED_APP_STORAGE_KEY);
    }
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  for (const listener of storageListeners) {
    listener();
  }
}

export function useSavedAppId(): string | undefined {
  return useSyncExternalStore(
    subscribeSavedAppId,
    getSavedAppIdSnapshot,
    getSavedAppIdServerSnapshot,
  );
}

const DashboardAppContext = createContext<string | null>(null);

export function DashboardAppProvider({
  appId,
  children,
}: {
  appId: string;
  children: ReactNode;
}) {
  return (
    <DashboardAppContext.Provider value={appId}>
      {children}
    </DashboardAppContext.Provider>
  );
}

export function buildScopedSearchParams(
  searchParams: { toString(): string },
  selectedAppId: string,
): URLSearchParams {
  const params = new URLSearchParams(searchParams.toString());
  if (selectedAppId && !params.get("appId")) {
    params.set("appId", selectedAppId);
  }
  return params;
}

export function replaceSearchParams(
  pathname: string,
  selectedAppId: string,
  mutate: (params: URLSearchParams) => void,
) {
  const current = window.location.search.replace(/^\?/, "");
  const params = new URLSearchParams(current);
  mutate(params);
  if (selectedAppId && !params.get("appId")) {
    params.set("appId", selectedAppId);
  }
  const next = params.toString();
  if (next !== current) {
    const nextUrl = next ? `${pathname}?${next}` : pathname;
    window.history.replaceState(null, "", nextUrl);
  }
}

export function useDashboardContext() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const contextAppId = useContext(DashboardAppContext);

  const selectedAppId = contextAppId ?? (searchParams.get("appId") || "");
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
      replaceSearchParams(pathname, selectedAppId, (params) => {
        if (params.get(key) === value) {
          params.delete(key);
        } else {
          params.set(key, value);
        }
      });
    },
    [pathname, selectedAppId],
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
