"use client";

import { useState, useEffect, useCallback } from "react";
import {
  BarChart3,
  Clock,
  Globe,
  Monitor,
  MousePointerClick,
  Users,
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
import type { BreakdownItem, DashboardSummary } from "@/lib/types";
import { useDashboardContext } from "@/hooks/useDashboardContext";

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

export default function OverviewPage() {
  const { selectedAppId, range, filters } = useDashboardContext();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchSummary = useCallback(async () => {
    if (!selectedAppId) {
      setSummary(null);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({
        appId: selectedAppId,
        range,
        ...Object.fromEntries(
          Object.entries(filters).filter(([, v]) => v !== null) as [string, string][]
        ),
      });
      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as DashboardSummary;
        setSummary(data);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedAppId, range, filters]);

  useEffect(() => {
    void fetchSummary();

    // Auto-refresh every 10 seconds
    const interval = setInterval(() => {
      void fetchSummary();
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchSummary]);

  if (!selectedAppId) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <BarChart3 className="mx-auto mb-3 h-10 w-10 text-indigo-400" />
        <h2 className="text-lg font-semibold text-white">
          No application selected
        </h2>
        <p className="mt-2 text-sm text-zinc-400">
          Select an app from the dropdown or create a new one.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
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

      {/* Traffic Chart */}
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
              {loading ? "Loading..." : "No traffic recorded in this time range yet."}
            </div>
          )}
        </div>
      </section>

      {/* Breakdown Cards */}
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
  );
}
