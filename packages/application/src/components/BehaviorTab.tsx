"use client";

import { TrendingUp, TrendingDown, Users, Activity, ArrowRight } from "lucide-react";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis, CartesianGrid } from "recharts";

interface BehaviorMetrics {
  bounceRate: number;
  avgSessionDepth: number;
  newVisitors: number;
  returningVisitors: number;
  activitySeries: Array<{ day: string; dau: number; wau: number; mau: number }>;
  entryPages: Array<{ label: string; count: number; uniqueVisitors: number }>;
  exitPages: Array<{ label: string; count: number; uniqueVisitors: number }>;
  pathTransitions: Array<{ fromPath: string; toPath: string; count: number }>;
}

interface Props {
  metrics: BehaviorMetrics;
}

function MetricCard({
  title,
  value,
  change,
  icon: Icon,
  format = "number",
}: {
  title: string;
  value: number;
  change?: number;
  icon: React.ElementType;
  format?: "number" | "percent";
}) {
  const formatted =
    format === "percent" ? `${value.toFixed(1)}%` : value.toLocaleString();

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-zinc-400">{title}</p>
          <p className="mt-2 text-3xl font-semibold text-white">{formatted}</p>
          {change !== undefined && (
            <div className="mt-2 flex items-center gap-1 text-sm">
              {change > 0 ? (
                <TrendingUp className="h-4 w-4 text-green-400" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-400" />
              )}
              <span
                className={change > 0 ? "text-green-400" : "text-red-400"}
              >
                {Math.abs(change).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
        <div className="rounded-lg bg-indigo-500/15 p-3">
          <Icon className="h-6 w-6 text-indigo-400" />
        </div>
      </div>
    </div>
  );
}

export function BehaviorTab({ metrics }: Props) {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard
          title="Bounce Rate"
          value={metrics.bounceRate}
          icon={TrendingDown}
          format="percent"
        />
        <MetricCard
          title="Avg Session Depth"
          value={metrics.avgSessionDepth}
          icon={Activity}
        />
        <MetricCard
          title="New Visitors"
          value={metrics.newVisitors}
          icon={Users}
        />
        <MetricCard
          title="Returning Visitors"
          value={metrics.returningVisitors}
          icon={Users}
        />
      </div>

      {/* DAU/WAU/MAU Chart */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="mb-4 text-sm font-semibold text-zinc-200">
          Active Users (DAU / WAU / MAU)
        </h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={metrics.activitySeries}>
            <defs>
              <linearGradient id="dau" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#818cf8" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="wau" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#34d399" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="mau" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#fbbf24" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
            <XAxis
              dataKey="day"
              stroke="#71717a"
              tick={{ fontSize: 12 }}
              tickFormatter={(value) => new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
            />
            <YAxis stroke="#71717a" tick={{ fontSize: 12 }} />
            <Tooltip
              contentStyle={{
                backgroundColor: "#18181b",
                border: "1px solid #27272a",
                borderRadius: "8px",
                color: "#fafafa",
              }}
            />
            <Area
              type="monotone"
              dataKey="mau"
              stroke="#fbbf24"
              fillOpacity={1}
              fill="url(#mau)"
              name="MAU"
            />
            <Area
              type="monotone"
              dataKey="wau"
              stroke="#34d399"
              fillOpacity={1}
              fill="url(#wau)"
              name="WAU"
            />
            <Area
              type="monotone"
              dataKey="dau"
              stroke="#818cf8"
              fillOpacity={1}
              fill="url(#dau)"
              name="DAU"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Entry & Exit Pages */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h3 className="mb-4 text-sm font-semibold text-zinc-200">
            Top Entry Pages
          </h3>
          <div className="space-y-2">
            {metrics.entryPages.slice(0, 10).map((page, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <code className="truncate text-indigo-300">{page.label}</code>
                <span className="font-semibold text-zinc-200">{page.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
          <h3 className="mb-4 text-sm font-semibold text-zinc-200">
            Top Exit Pages
          </h3>
          <div className="space-y-2">
            {metrics.exitPages.slice(0, 10).map((page, idx) => (
              <div key={idx} className="flex items-center justify-between text-sm">
                <code className="truncate text-indigo-300">{page.label}</code>
                <span className="font-semibold text-zinc-200">{page.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Page Flow */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <h3 className="mb-4 text-sm font-semibold text-zinc-200">
          Top Page Transitions
        </h3>
        <div className="space-y-2">
          {metrics.pathTransitions.slice(0, 15).map((transition, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 rounded-lg bg-zinc-800/50 p-3"
            >
              <code className="flex-1 truncate text-xs text-indigo-300">
                {transition.fromPath}
              </code>
              <ArrowRight className="h-4 w-4 shrink-0 text-zinc-500" />
              <code className="flex-1 truncate text-xs text-purple-300">
                {transition.toPath}
              </code>
              <span className="shrink-0 font-semibold text-zinc-200">
                {transition.count}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
