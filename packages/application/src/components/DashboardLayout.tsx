"use client";

import { useState, useEffect, useCallback, FormEvent } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  Activity,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { AnalyticsApp } from "@/lib/types";
import { GlobalFilters, FilterState } from "@/components/GlobalFilters";
import { DashboardSidebar } from "@/components/DashboardSidebar";
import { SessionTimelineDrawer } from "@/components/SessionTimelineDrawer";
import { CoreAutocomplete } from "@/components/core/CoreAutocomplete";

interface Props {
  apps: AnalyticsApp[];
  userEmail: string;
  children: React.ReactNode;
}

type TimeRange = "24h" | "7d" | "30d" | "90d";

export function DashboardLayoutClient({ apps: initialApps, userEmail, children }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  
  const [apps, setApps] = useState<AnalyticsApp[]>(initialApps);
  const [selectedAppId, setSelectedAppId] = useState<string>(
    searchParams.get("appId") || initialApps[0]?.id || "",
  );
  const [range, setRange] = useState<TimeRange>(
    (searchParams.get("range") as TimeRange) || "7d"
  );
  const [showNewAppModal, setShowNewAppModal] = useState(false);
  const [newAppName, setNewAppName] = useState("");
  const [newAppSlug, setNewAppSlug] = useState("");
  const [creatingApp, setCreatingApp] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  
  const [filters, setFilters] = useState<FilterState>({
    country: searchParams.get("country"),
    browser: searchParams.get("browser"),
    device: searchParams.get("device"),
    utmSource: searchParams.get("utmSource"),
    path: searchParams.get("path"),
  });
  
  const [drawerVisitor, setDrawerVisitor] = useState<string | null>(
    searchParams.get("visitor")
  );
  const [drawerSession, setDrawerSession] = useState<string | null>(
    searchParams.get("session")
  );

  // Update URL when filters/params change
  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedAppId) params.set("appId", selectedAppId);
    if (range !== "7d") params.set("range", range);
    if (filters.country) params.set("country", filters.country);
    if (filters.browser) params.set("browser", filters.browser);
    if (filters.device) params.set("device", filters.device);
    if (filters.utmSource) params.set("utmSource", filters.utmSource);
    if (filters.path) params.set("path", filters.path);
    if (drawerVisitor) params.set("visitor", drawerVisitor);
    if (drawerSession) params.set("session", drawerSession);

    const newUrl = `${pathname}?${params.toString()}`;
    router.replace(newUrl, { scroll: false });
  }, [selectedAppId, range, filters, drawerVisitor, drawerSession, pathname, router]);

  const selectedApp = apps.find((a) => a.id === selectedAppId) ?? null;

  const handleAppChange = useCallback((appId: string) => {
    setSelectedAppId(appId);
    setFilters({
      country: null,
      browser: null,
      device: null,
      utmSource: null,
      path: null,
    });
  }, []);

  const handleRangeChange = useCallback((newRange: TimeRange) => {
    setRange(newRange);
  }, []);

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  async function handleCreateApp(e: FormEvent) {
    e.preventDefault();
    setCreatingApp(true);
    setAppError(null);

    try {
      const res = await fetch("/api/apps", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newAppName,
          slug: newAppSlug || newAppName,
        }),
      });
      const data = (await res.json()) as { app?: AnalyticsApp; error?: string };
      if (!res.ok || !data.app) {
        setAppError(data.error || "Failed to create app");
        return;
      }
      setApps((prev) => [data.app!, ...prev]);
      setSelectedAppId(data.app.id);
      setNewAppName("");
      setNewAppSlug("");
      setShowNewAppModal(false);
      router.push("/setup");
    } finally {
      setCreatingApp(false);
    }
  }

  async function handleDeleteApp(id: string) {
    const res = await fetch(`/api/apps?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      const nextApps = apps.filter((a) => a.id !== id);
      setApps(nextApps);
      setSelectedAppId(nextApps[0]?.id || "");
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Sidebar Navigation */}
      <DashboardSidebar 
        activeTab={pathname.split("/")[1] as "overview" | "behavior" | "clicks" | "friction" | "heatmap" | "funnel" | "users" | "events" | "setup" || "overview"} 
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
              {apps.length > 0 && (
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
                    disableClearable
                    placeholder="Select app"
                    sx={{ fontSize: "0.875rem", fontWeight: 500 }}
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowNewAppModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                New App
              </button>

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
                onClick={() => router.refresh()}
                aria-label="Refresh analytics"
                className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
              >
                <RefreshCw className="h-4 w-4" />
              </button>

              {selectedApp && (
                <button
                  type="button"
                  onClick={() => void handleDeleteApp(selectedApp.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-400 transition hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/30"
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
              onFiltersChange={setFilters}
              onExport={async (format) => {
                const params = new URLSearchParams({
                  appId: selectedAppId,
                  range,
                  format,
                  ...Object.fromEntries(
                    Object.entries(filters).filter(([, v]) => v !== null)
                  ),
                });
                window.open(`/api/analytics/export?${params.toString()}`, "_blank");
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
        onClose={() => {
          setDrawerVisitor(null);
          setDrawerSession(null);
        }}
      />
    </div>
  );
}

// Re-export with original name for backward compatibility
export { DashboardLayoutClient as DashboardLayout };
