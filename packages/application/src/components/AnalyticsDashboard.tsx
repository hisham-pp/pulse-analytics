"use client";

import { useState, useEffect, useCallback, FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Check,
  Clock,
  Copy,
  Globe,
  LogOut,
  Monitor,
  MousePointerClick,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { createClient } from "@/lib/supabase/client";
import type {
  AnalyticsApp,
  BreakdownItem,
  DashboardSummary,
} from "@/lib/types";
import { GlobalFilters, FilterState } from "@/components/GlobalFilters";
import { SessionTimelineDrawer } from "@/components/SessionTimelineDrawer";
import { FrictionTable } from "@/components/FrictionTable";
import { BehaviorTab } from "@/components/BehaviorTab";
import { ClickHeatmap } from "@/components/ClickHeatmap";
import { FunnelBuilder } from "@/components/FunnelBuilder";
import { DashboardSidebar } from "@/components/DashboardSidebar";

interface Props {
  initialApps: AnalyticsApp[];
  userEmail: string;
}

type TabId = "overview" | "clicks" | "users" | "events" | "behavior" | "friction" | "heatmap" | "funnel" | "setup";
type TimeRange = "24h" | "7d" | "30d" | "90d";

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

function BreakdownCard({
  title,
  items,
  emptyLabel = "No data yet",
}: {
  title: string;
  items: BreakdownItem[];
  emptyLabel?: string;
}) {
  const max = items.reduce((acc, item) => Math.max(acc, item.count), 1);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
        <span className="text-xs text-zinc-500">Events / Visitors</span>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-zinc-500">{emptyLabel}</p>
      ) : (
        <ul className="space-y-2.5">
          {items.map((item) => {
            const pct = Math.max(4, Math.round((item.count / max) * 100));
            return (
              <li key={item.label} className="relative overflow-hidden rounded-lg">
                <div
                  className="absolute inset-y-0 left-0 rounded-lg bg-indigo-500/12"
                  style={{ width: `${pct}%` }}
                />
                <div className="relative flex items-center justify-between px-3 py-1.5 text-xs">
                  <span className="truncate pr-3 font-medium text-zinc-200">
                    {item.label}
                  </span>
                  <span className="shrink-0 tabular-nums text-zinc-400">
                    <strong className="font-semibold text-zinc-100">
                      {item.count.toLocaleString()}
                    </strong>{" "}
                    <span className="text-zinc-500">({item.uniqueVisitors})</span>
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function AnalyticsDashboard({ initialApps, userEmail }: Props) {
  const router = useRouter();
  const [apps, setApps] = useState<AnalyticsApp[]>(initialApps);
  const [selectedAppId, setSelectedAppId] = useState<string>(
    initialApps[0]?.id ?? "",
  );
  const [range, setRange] = useState<TimeRange>("7d");
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [showNewAppModal, setShowNewAppModal] = useState(false);
  const [newAppName, setNewAppName] = useState("");
  const [newAppSlug, setNewAppSlug] = useState("");
  const [creatingApp, setCreatingApp] = useState(false);
  const [appError, setAppError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://your-analytics-domain.vercel.app");
  
  // Filter and Drawer state
  const [filters, setFilters] = useState<FilterState>({
    country: null,
    browser: null,
    device: null,
    utmSource: null,
    path: null,
  });
  const [drawerVisitor, setDrawerVisitor] = useState<string | null>(null);
  const [drawerSession, setDrawerSession] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const selectedApp = apps.find((a) => a.id === selectedAppId) ?? null;

  const fetchSummary = useCallback(async () => {
    if (!selectedAppId) {
      setSummary(null);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(
        `/api/analytics?appId=${encodeURIComponent(selectedAppId)}&range=${range}`,
      );
      if (res.ok) {
        const data = (await res.json()) as DashboardSummary;
        setSummary(data);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedAppId, range]);

  useEffect(() => {
    void fetchSummary();
    
    // Auto-refresh every 10 seconds for live updates
    const interval = setInterval(() => {
      void fetchSummary();
    }, 10000);
    
    return () => clearInterval(interval);
  }, [fetchSummary]);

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
      setActiveTab("setup");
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
      setSelectedAppId(nextApps[0]?.id ?? "");
    }
  }

  const sdkSnippet = selectedApp
    ? `// 1. Install from npm:
// npm install pulse-analytics-sdk
// or: pnpm add pulse-analytics-sdk
// or: yarn add pulse-analytics-sdk

// 2. Add to your root layout.tsx (just like @vercel/analytics):
import { Analytics } from "pulse-analytics-sdk";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics
          appId="${selectedApp.slug}"
          endpoint="${origin}/api/collect"
        />
      </body>
    </html>
  );
}`
    : "";

  async function copySnippet() {
    if (!sdkSnippet) return;
    await navigator.clipboard.writeText(sdkSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Sidebar Navigation */}
      <DashboardSidebar activeTab={activeTab} onTabChange={setActiveTab} />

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
              <select
                aria-label="Select application"
                value={selectedAppId}
                onChange={(e) => setSelectedAppId(e.target.value)}
                className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm font-medium text-zinc-100 outline-none focus:border-indigo-500"
              >
                {apps.map((app) => (
                  <option key={app.id} value={app.id}>
                    {app.name} ({app.slug})
                  </option>
                ))}
              </select>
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
                  onClick={() => setRange(r)}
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
              onClick={() => void fetchSummary()}
              disabled={loading}
              aria-label="Refresh analytics"
              className="rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:bg-zinc-800 hover:text-white disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
            </button>
            
            {loading && (
              <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                <span>Updating...</span>
              </div>
            )}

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
        {/* Global Filters (shown when app is selected) */}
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

        {apps.length === 0 ? (
          <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
            <BarChart3 className="mx-auto mb-3 h-10 w-10 text-indigo-400" />
            <h2 className="text-lg font-semibold text-white">
              Register your first application
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Create an app (for example <code className="text-indigo-300">gi-helper</code>) to get your{" "}
              <code className="text-indigo-300">&lt;Analytics /&gt;</code> snippet and start collecting pageviews, clicks, browsers, countries, and users.
            </p>
            <button
              type="button"
              onClick={() => setShowNewAppModal(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Create First App
            </button>
          </div>
        ) : (
          <>
            {/* KPI Cards */}
            <section className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              {[
                {
                  label: "Pageviews",
                  value: summary?.totalPageviews ?? 0,
                  icon: BarChart3,
                },
                {
                  label: "Unique Visitors",
                  value: summary?.uniqueVisitors ?? 0,
                  icon: Users,
                },
                {
                  label: "Sessions",
                  value: summary?.totalSessions ?? 0,
                  icon: Globe,
                },
                {
                  label: "Total Clicks",
                  value: summary?.totalClicks ?? 0,
                  icon: MousePointerClick,
                },
                {
                  label: "Identified Users",
                  value: summary?.identifiedUsers ?? 0,
                  icon: Monitor,
                },
                {
                  label: "Avg. Time on Page",
                  value: formatDuration(summary?.avgDurationMs ?? 0),
                  icon: Clock,
                },
              ].map((kpi) => {
                const Icon = kpi.icon;
                return (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
                  >
                    <div className="flex items-center justify-between text-xs text-zinc-400">
                      <span>{kpi.label}</span>
                      <Icon className="h-3.5 w-3.5 text-zinc-500" />
                    </div>
                    <p className="mt-2 text-2xl font-semibold tabular-nums text-white">
                      {typeof kpi.value === "number"
                        ? kpi.value.toLocaleString()
                        : kpi.value}
                    </p>
                  </div>
                );
              })}
            </section>

            {/* Overview Tab */}
            {activeTab === "overview" && (
              <div className="space-y-6">
                <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
                  <h2 className="mb-4 text-sm font-semibold text-zinc-200">
                    Traffic & Clicks Over Time ({range})
                  </h2>
                  <div className="h-72 w-full">
                    {summary && summary.timeseries.length > 0 ? (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={summary.timeseries}>
                          <defs>
                            <linearGradient id="pvGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#6366f1" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                            </linearGradient>
                            <linearGradient id="clkGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                          <XAxis dataKey="bucket" stroke="#71717a" fontSize={11} />
                          <YAxis stroke="#71717a" fontSize={11} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: "#18181b",
                              borderColor: "#3f3f46",
                              borderRadius: "8px",
                              fontSize: "12px",
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="pageviews"
                            name="Pageviews"
                            stroke="#6366f1"
                            fill="url(#pvGrad)"
                            strokeWidth={2}
                          />
                          <Area
                            type="monotone"
                            dataKey="visitors"
                            name="Visitors"
                            stroke="#f59e0b"
                            fill="transparent"
                            strokeWidth={2}
                          />
                          <Area
                            type="monotone"
                            dataKey="clicks"
                            name="Clicks"
                            stroke="#10b981"
                            fill="url(#clkGrad)"
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-zinc-500">
                        No traffic recorded in this time range yet.
                      </div>
                    )}
                  </div>
                </section>

                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <BreakdownCard title="Top Pages" items={summary?.topPages ?? []} />
                  <BreakdownCard title="Countries" items={summary?.countries ?? []} />
                  <BreakdownCard title="Browsers" items={summary?.browsers ?? []} />
                  <BreakdownCard
                    title="Operating Systems"
                    items={summary?.operatingSystems ?? []}
                  />
                  <BreakdownCard title="Devices" items={summary?.devices ?? []} />
                  <BreakdownCard title="Referrers" items={summary?.referrers ?? []} />
                </div>
              </div>
            )}

            {/* Clicks Tab */}
            {activeTab === "clicks" && (
              <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h2 className="mb-4 text-sm font-semibold text-zinc-200">
                  Everywhere Users Clicked
                </h2>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Click tracking table"
                  className="table-wrapper"
                >
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-400">
                        <th className="py-2.5 pr-4 font-medium">Element</th>
                        <th className="py-2.5 pr-4 font-medium">Text / Label</th>
                        <th className="py-2.5 pr-4 font-medium">Page Path</th>
                        <th className="py-2.5 pr-4 font-medium">Selector</th>
                        <th className="py-2.5 pr-4 text-right font-medium">Clicks</th>
                        <th className="py-2.5 text-right font-medium">Visitors</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {(summary?.topClicks ?? []).length === 0 ? (
                        <tr>
                          <td
                            colSpan={6}
                            className="py-8 text-center text-zinc-500"
                          >
                            No click events recorded yet.
                          </td>
                        </tr>
                      ) : (
                        summary?.topClicks.map((click, idx) => (
                          <tr key={`${click.path}-${click.selector}-${idx}`}>
                            <td className="py-2.5 pr-4">
                              <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-indigo-300">
                                &lt;{click.tag}&gt;
                              </span>
                            </td>
                            <td className="max-w-xs truncate py-2.5 pr-4 font-medium text-zinc-200">
                              {click.text}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-zinc-400">
                              {click.path}
                            </td>
                            <td className="max-w-xs truncate py-2.5 pr-4 font-mono text-zinc-500">
                              {click.selector}
                            </td>
                            <td className="py-2.5 pr-4 text-right font-semibold tabular-nums text-white">
                              {click.count}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-zinc-400">
                              {click.uniqueVisitors}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Users Tab */}
            {activeTab === "users" && (
              <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h2 className="mb-4 text-sm font-semibold text-zinc-200">
                  Visitors & Identified Users
                </h2>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Visitors and users table"
                  className="table-wrapper"
                >
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-400">
                        <th className="py-2.5 pr-4 font-medium">User / Visitor ID</th>
                        <th className="py-2.5 pr-4 font-medium">Country</th>
                        <th className="py-2.5 pr-4 font-medium">Browser / OS</th>
                        <th className="py-2.5 pr-4 font-medium">Device</th>
                        <th className="py-2.5 pr-4 text-right font-medium">Views</th>
                        <th className="py-2.5 pr-4 text-right font-medium">Clicks</th>
                        <th className="py-2.5 pr-4 text-right font-medium">Sessions</th>
                        <th className="py-2.5 text-right font-medium">Last Seen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {(summary?.users ?? []).length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-8 text-center text-zinc-500"
                          >
                            No visitors recorded yet.
                          </td>
                        </tr>
                      ) : (
                        summary?.users.map((u) => (
                          <tr 
                            key={u.identity}
                            onClick={() => setDrawerVisitor(u.identity)}
                            className="cursor-pointer hover:bg-zinc-800/50 transition"
                          >
                            <td className="py-2.5 pr-4">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`h-2 w-2 rounded-full ${
                                    u.isIdentified
                                      ? "bg-emerald-400"
                                      : "bg-zinc-600"
                                  }`}
                                />
                                <span className="font-mono text-zinc-200">
                                  {u.userEmail || u.identity}
                                </span>
                              </div>
                            </td>
                            <td className="py-2.5 pr-4 text-zinc-300">
                              {u.country || "Unknown"}
                            </td>
                            <td className="py-2.5 pr-4 text-zinc-300">
                              {u.browser || "Unknown"} / {u.os || "Unknown"}
                            </td>
                            <td className="py-2.5 pr-4 capitalize text-zinc-400">
                              {u.deviceType || "desktop"}
                            </td>
                            <td className="py-2.5 pr-4 text-right tabular-nums text-white">
                              {u.pageviews}
                            </td>
                            <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-300">
                              {u.clicks}
                            </td>
                            <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-400">
                              {u.sessions}
                            </td>
                            <td className="py-2.5 text-right tabular-nums text-zinc-400">
                              {new Date(u.lastSeen).toLocaleString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Live Events Tab */}
            {activeTab === "events" && (
              <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
                <h2 className="mb-4 text-sm font-semibold text-zinc-200">
                  Recent Events (Latest 50)
                </h2>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label="Recent events table"
                  className="table-wrapper"
                >
                  <table className="w-full border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-zinc-800 text-zinc-400">
                        <th className="py-2.5 pr-4 font-medium">Time</th>
                        <th className="py-2.5 pr-4 font-medium">Type</th>
                        <th className="py-2.5 pr-4 font-medium">Path</th>
                        <th className="py-2.5 pr-4 font-medium">Detail</th>
                        <th className="py-2.5 pr-4 font-medium">Country</th>
                        <th className="py-2.5 pr-4 font-medium">Browser</th>
                        <th className="py-2.5 font-medium">Visitor / User</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800/70">
                      {(summary?.recentEvents ?? []).length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="py-8 text-center text-zinc-500"
                          >
                            No events recorded yet.
                          </td>
                        </tr>
                      ) : (
                        summary?.recentEvents.map((ev) => (
                          <tr key={ev.id}>
                            <td className="whitespace-nowrap py-2.5 pr-4 tabular-nums text-zinc-400">
                              {new Date(ev.created_at).toLocaleTimeString()}
                            </td>
                            <td className="py-2.5 pr-4">
                              <span
                                className={`rounded px-1.5 py-0.5 font-medium ${
                                  ev.event_type === "click"
                                    ? "bg-emerald-500/15 text-emerald-300"
                                    : ev.event_type === "pageview"
                                      ? "bg-indigo-500/15 text-indigo-300"
                                      : "bg-amber-500/15 text-amber-300"
                                }`}
                              >
                                {ev.event_type}
                              </span>
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-zinc-200">
                              {ev.path}
                            </td>
                            <td className="max-w-xs truncate py-2.5 pr-4 text-zinc-400">
                              {ev.event_type === "click"
                                ? `${ev.click_tag ?? ""} "${ev.click_text ?? ""}"`
                                : ev.event_name || ev.title || "-"}
                            </td>
                            <td className="py-2.5 pr-4 text-zinc-300">
                              {ev.country || "Unknown"}
                            </td>
                            <td className="py-2.5 pr-4 text-zinc-300">
                              {ev.browser || "Unknown"}
                            </td>
                            <td className="max-w-[140px] truncate py-2.5 font-mono text-zinc-400">
                              {ev.user_email || ev.user_id || ev.visitor_id}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Setup / SDK Tab */}
            {activeTab === "setup" && selectedApp && (
              <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-white">
                      Connect {selectedApp.name}
                    </h2>
                    <p className="mt-1 text-xs text-zinc-400">
                      Install the SDK from npm and drop the{" "}
                      <code className="text-indigo-300">&lt;Analytics /&gt;</code>{" "}
                      component into your app layout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copySnippet()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Snippet
                      </>
                    )}
                  </button>
                </div>

                <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
                  {sdkSnippet}
                </pre>
              </section>
            )}

            {/* Behavior Tab */}
            {activeTab === "behavior" && summary && (
              <BehaviorTab
                metrics={{
                  bounceRate: summary.bounceRate,
                  avgSessionDepth: summary.avgSessionDepth,
                  newVisitors: summary.newVisitors,
                  returningVisitors: summary.returningVisitors,
                  activitySeries: summary.activitySeries || [],
                  entryPages: summary.entryPages || [],
                  exitPages: summary.exitPages || [],
                  pathTransitions: summary.pathTransitions || [],
                }}
              />
            )}

            {/* Friction Tab */}
            {activeTab === "friction" && summary && (
              <FrictionTable
                items={summary.frictionItems || []}
                onViewDetails={(item) => {
                  // Could open drawer for specific session
                  console.log("View friction details:", item);
                }}
              />
            )}

            {/* Heatmap Tab */}
            {activeTab === "heatmap" && summary && (
              <ClickHeatmap
                points={summary.heatmapPoints || []}
                paths={summary.facets?.paths || ["/"]}
                devices={summary.facets?.devices || []}
                selectedPath={summary.facets?.paths?.[0] || "/"}
                selectedDevice=""
                onPathChange={(path) => console.log("Path changed:", path)}
                onDeviceChange={(device) => console.log("Device changed:", device)}
              />
            )}

            {/* Funnel Tab */}
            {activeTab === "funnel" && selectedAppId && (
              <FunnelBuilder appId={selectedAppId} range={range} />
            )}
          </>
        )}
      </main>
      </div>
      {/* End Main Content with Sidebar Offset */}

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
