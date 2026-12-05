"use client";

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
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { BreakdownCard, ReferrersCard } from "@/components/OverviewBreakdowns";

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

export default function OverviewPage() {
  const {
    selectedAppId,
    range,
    filters,
    toggleFilter,
    data: summary,
    isLoading: loading,
  } = useDashboardSummary(10000);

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
        <BreakdownCard
          title="Top Pages"
          items={summary?.topPages ?? []}
          filters={filters}
          onToggleFilter={toggleFilter}
        />
        <BreakdownCard
          title="Countries"
          items={summary?.countries ?? []}
          kind="country"
          filters={filters}
          onToggleFilter={toggleFilter}
        />
        <BreakdownCard
          title="Browsers"
          items={summary?.browsers ?? []}
          kind="browser"
          filters={filters}
          onToggleFilter={toggleFilter}
        />
        <BreakdownCard
          title="Operating Systems"
          items={summary?.operatingSystems ?? []}
          kind="os"
          filters={filters}
          onToggleFilter={toggleFilter}
        />
        <BreakdownCard
          title="Devices"
          items={summary?.devices ?? []}
          kind="device"
          filters={filters}
          onToggleFilter={toggleFilter}
        />
        <ReferrersCard
          referrers={summary?.referrers ?? []}
          utmAttribution={summary?.utmAttribution ?? []}
          filters={filters}
          onToggleFilter={toggleFilter}
        />
      </div>
    </div>
  );
}
