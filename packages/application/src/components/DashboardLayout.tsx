"use client";

import { useState, useEffect, useCallback, useMemo, FormEvent } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Activity,
  LogOut,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AnalyticsApp, TimeRange } from "@/lib/types";
import { GlobalFilters, FilterState } from "@/components/GlobalFilters";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { SessionTimelineDrawer } from "@/components/SessionTimelineDrawer";
import { CoreAutocomplete } from "@/components/core/CoreAutocomplete";
import { useAppDispatch } from "@/store/hooks";
import {
  analyticsApi,
  extractApiErrorMessage,
  useCreateAppMutation,
  useDeleteAppMutation,
  useExportAnalyticsMutation,
  useGetAppsQuery,
} from "@/store/services/analyticsApi";

interface Props {
  apps: AnalyticsApp[];
  userEmail: string;
  children: React.ReactNode;
}

const VALID_RANGES: ReadonlySet<string> = new Set(["24h", "7d", "30d", "90d"]);

export function DashboardLayoutClient({
  apps: initialApps,
  userEmail,
  children,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const { data: queriedApps } = useGetAppsQuery();
  const apps = queriedApps ?? initialApps;

  const [createApp, { isLoading: creatingApp }] = useCreateAppMutation();
  const [deleteApp] = useDeleteAppMutation();
  const [exportAnalytics] = useExportAnalyticsMutation();

  const [showNewAppModal, setShowNewAppModal] = useState(false);
  const [newAppName, setNewAppName] = useState("");
  const [newAppSlug, setNewAppSlug] = useState("");
  const [appError, setAppError] = useState<string | null>(null);

  const urlAppId = searchParams.get("appId") || "";
  const selectedAppId = useMemo(() => {
    if (urlAppId && apps.some((a) => a.id === urlAppId)) {
      return urlAppId;
    }
    return apps[0]?.id || "";
  }, [apps, urlAppId]);

  const rawRange = searchParams.get("range") || "7d";
  const range: TimeRange = VALID_RANGES.has(rawRange)
    ? (rawRange as TimeRange)
    : "7d";

  const country = searchParams.get("country");
  const browser = searchParams.get("browser");
  const os = searchParams.get("os");
  const device = searchParams.get("device");
  const utmSource = searchParams.get("utmSource");
  const pathFilter = searchParams.get("path");
  const referrer = searchParams.get("referrer");
  const eventNameFilter = searchParams.get("eventName");

  const filters = useMemo<FilterState>(
    () => ({
      country,
      browser,
      os,
      device,
      utmSource,
      path: pathFilter,
      referrer,
      eventName: eventNameFilter,
    }),
    [country, browser, os, device, utmSource, pathFilter, referrer, eventNameFilter],
  );

  const drawerVisitor = searchParams.get("visitor");
  const drawerSession = searchParams.get("session");

  const replaceParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      const current = searchParams.toString();
      const params = new URLSearchParams(current);
      mutate(params);
      const next = params.toString();
      if (next !== current) {
        router.replace(next ? `${pathname}?${next}` : pathname, {
          scroll: false,
        });
      }
    },
    [pathname, router, searchParams],
  );

  // Ensure URL carries a valid appId when apps exist without overwriting other params
  useEffect(() => {
    if (!selectedAppId || urlAppId === selectedAppId) return;
    replaceParams((params) => {
      params.set("appId", selectedAppId);
    });
  }, [selectedAppId, urlAppId, replaceParams]);

  const selectedApp = apps.find((a) => a.id === selectedAppId) ?? null;

  const handleAppChange = useCallback(
    (appId: string) => {
      replaceParams((params) => {
        params.set("appId", appId);
        params.delete("country");
        params.delete("browser");
        params.delete("os");
        params.delete("device");
        params.delete("utmSource");
        params.delete("path");
        params.delete("referrer");
        params.delete("eventName");
      });
    },
    [replaceParams],
  );

  const handleRangeChange = useCallback(
    (newRange: TimeRange) => {
      replaceParams((params) => {
        if (newRange === "7d") {
          params.delete("range");
        } else {
          params.set("range", newRange);
        }
      });
    },
    [replaceParams],
  );

  const handleFiltersChange = useCallback(
    (nextFilters: FilterState) => {
      replaceParams((params) => {
        const entries: Array<[keyof FilterState, string | null]> = [
          ["country", nextFilters.country],
          ["browser", nextFilters.browser],
          ["os", nextFilters.os],
          ["device", nextFilters.device],
          ["utmSource", nextFilters.utmSource],
          ["path", nextFilters.path],
          ["referrer", nextFilters.referrer],
          ["eventName", nextFilters.eventName ?? null],
        ];
        for (const [key, value] of entries) {
          if (value) {
            params.set(key, value);
          } else {
            params.delete(key);
          }
        }
      });
    },
    [replaceParams],
  );

  const handleCloseDrawer = useCallback(() => {
    replaceParams((params) => {
      params.delete("visitor");
      params.delete("session");
    });
  }, [replaceParams]);

  function handleManualRefresh() {
    dispatch(
      analyticsApi.util.invalidateTags(["Apps", "Analytics", "Filters", "Journey"]),
    );
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    dispatch(analyticsApi.util.resetApiState());
    router.push("/login");
    router.refresh();
  }

  async function handleCreateApp(e: FormEvent) {
    e.preventDefault();
    setAppError(null);

    try {
      const created = await createApp({
        name: newAppName,
        slug: newAppSlug || newAppName,
      }).unwrap();

      setNewAppName("");
      setNewAppSlug("");
      setShowNewAppModal(false);

      const params = new URLSearchParams(searchParams.toString());
      params.set("appId", created.id);
      router.push(`/setup?${params.toString()}`);
    } catch (err) {
      setAppError(extractApiErrorMessage(err, "Failed to create app"));
    }
  }

  async function handleDeleteApp(id: string) {
    try {
      await deleteApp(id).unwrap();
      if (selectedAppId === id) {
        const nextApp = apps.find((a) => a.id !== id);
        replaceParams((params) => {
          if (nextApp) {
            params.set("appId", nextApp.id);
          } else {
            params.delete("appId");
          }
        });
      }
    } catch (err) {
      console.error("Failed to delete app:", err);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Sidebar Navigation */}
      <DashboardSidebar
        activeTab={
          (pathname.split("/")[1] as
            | "overview"
            | "behavior"
            | "clicks"
            | "special-events"
            | "friction"
            | "heatmap"
            | "funnel"
            | "users"
            | "events"
            | "setup") || "overview"
        }
        onTabChange={(tab) => router.push(`/${tab}`)}
      />

      {/* Main Content with Sidebar Offset */}
      <div className="lg:pl-64">
        {/* Top Navigation */}
        <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-base font-semibold tracking-tight text-white">
                  Pulse Analytics
                </h1>
                <p className="text-xs text-zinc-400">{userEmail}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-64">
                <CoreAutocomplete
                  value={apps.find((a) => a.id === selectedAppId) || null}
                  onChange={(_, newValue) => {
                    if (newValue) {
                      handleAppChange(newValue.id);
                    }
                  }}
                  options={apps}
                  getOptionLabel={(option) =>
                    typeof option === "string"
                      ? option
                      : `${option.name} (${option.slug})`
                  }
                  disableClearable={apps.length > 0}
                  noOptionsText="No apps yet"
                  placeholder={apps.length > 0 ? "Select app" : "Select or add app"}
                  dropdownAction={{
                    label: "Add New App",
                    onClick: () => setShowNewAppModal(true),
                  }}
                  sx={{ fontSize: "0.875rem", fontWeight: 500 }}
                />
              </div>

              <div className="flex rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                {(["24h", "7d", "30d", "90d"] as TimeRange[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => handleRangeChange(r)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                      range === r
                        ? "bg-zinc-800 text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleManualRefresh}
                aria-label="Refresh analytics"
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
              </button>

              {selectedApp && (
                <button
                  type="button"
                  onClick={() => void handleDeleteApp(selectedApp.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}

              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800 hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          {/* Global Filters */}
          {apps.length > 0 && selectedApp && (
            <GlobalFilters
              appId={selectedAppId}
              range={range}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onExport={async (format) => {
                await exportAnalytics({
                  appId: selectedAppId,
                  range,
                  format,
                  country: filters.country,
                  browser: filters.browser,
                  os: filters.os,
                  device: filters.device,
                  utmSource: filters.utmSource,
                  path: filters.path,
                  referrer: filters.referrer,
                  eventName: filters.eventName,
                }).unwrap();
              }}
            />
          )}

          {/* Page Content */}
          {children}
        </main>
      </div>

      {/* New App Modal */}
      {showNewAppModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-app-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="new-app-title" className="text-base font-semibold text-white">
                Register Application
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAppModal(false)}
                aria-label="Close modal"
                className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateApp} className="space-y-4">
              <div>
                <label
                  htmlFor="app-name"
                  className="mb-1 block text-xs font-medium text-zinc-300"
                >
                  App Name
                </label>
                <input
                  id="app-name"
                  type="text"
                  required
                  value={newAppName}
                  onChange={(e) => {
                    setNewAppName(e.target.value);
                    if (!newAppSlug) {
                      setNewAppSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/^-|-$/g, ""),
                      );
                    }
                  }}
                  placeholder="GI Helper"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="app-slug"
                  className="mb-1 block text-xs font-medium text-zinc-300"
                >
                  App ID (slug)
                </label>
                <input
                  id="app-slug"
                  type="text"
                  required
                  value={newAppSlug}
                  onChange={(e) => setNewAppSlug(e.target.value)}
                  placeholder="gi-helper"
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-indigo-500"
                />
              </div>

              {appError && (
                <p className="text-xs text-red-400" role="alert">
                  {appError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewAppModal(false)}
                  className="rounded-lg border border-zinc-700 px-3.5 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingApp}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {creatingApp ? "Creating..." : "Create App"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Session Timeline Drawer */}
      <SessionTimelineDrawer
        visitorId={drawerVisitor}
        sessionId={drawerSession}
        appId={selectedAppId}
        onClose={handleCloseDrawer}
      />
    </div>
  );
}

// Re-export with original name for backward compatibility
export { DashboardLayoutClient as DashboardLayout };
