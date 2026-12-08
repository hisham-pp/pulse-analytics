"use client";

import { useMemo } from "react";
import { Grid3X3, ScrollText } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { CohortRow, ScrollPageItem } from "@/lib/types";
import { MUTED_BADGE_STYLES } from "@/components/theme/mutedColors";
import { ChartCard, ChartTooltipContent } from "./ChartCard";

const WEEK_OFFSETS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function CohortRetentionMatrix({ cohorts }: { cohorts: CohortRow[] }) {
  return (
    <ChartCard
      title="Weekly Retention Cohorts"
      subtitle="Percentage of first-seen visitors returning in subsequent weeks"
      icon={<Grid3X3 className="h-4 w-4" aria-hidden="true" />}
      iconColor="#6366f1"
    >
      {cohorts.length === 0 ? (
        <div className="flex h-48 items-center justify-center text-xs text-slate-500">
          Retention cohorts will populate once visitor activity spans multiple days.
        </div>
      ) : (
        <div className="space-y-3">
          <div
            tabIndex={0}
            role="region"
            aria-label="Weekly retention cohort matrix"
            className="overflow-x-auto"
          >
            <table className="w-full min-w-[520px] border-separate border-spacing-1 text-left text-xs">
              <thead>
                <tr className="text-[11px] font-medium text-slate-400">
                  <th className="py-1.5 pr-3">Cohort Week</th>
                  <th className="px-2 py-1.5 text-right">Users</th>
                  {WEEK_OFFSETS.map((wk) => (
                    <th key={wk} className="px-1.5 py-1.5 text-center">
                      W{wk}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {cohorts.map((cohort) => (
                  <tr key={cohort.cohortWeek}>
                    <td className="whitespace-nowrap py-1 pr-3 font-mono text-[11px] text-slate-200">
                      {cohort.cohortWeek}
                    </td>
                    <td className="px-2 py-1 text-right font-semibold tabular-nums text-white">
                      {cohort.cohortSize.toLocaleString()}
                    </td>
                    {WEEK_OFFSETS.map((wk) => {
                      const raw = cohort.retention?.[String(wk)];
                      const pct =
                        raw !== undefined && cohort.cohortSize > 0
                          ? Math.round((raw / cohort.cohortSize) * 100)
                          : null;

                      const opacity =
                        pct !== null
                          ? Math.max(0.14, Math.min(0.88, pct / 100))
                          : 0;

                      return (
                        <td
                          key={wk}
                          title={
                            pct !== null
                              ? `Week ${wk}: ${raw} of ${cohort.cohortSize} visitors (${pct}%)`
                              : `Week ${wk}: no data yet`
                          }
                          className="rounded-lg border border-white/[0.04] px-2 py-2 text-center font-medium tabular-nums"
                          style={{
                            backgroundColor:
                              pct !== null
                                ? `rgba(99, 102, 241, ${opacity})`
                                : "rgba(15, 23, 42, 0.55)",
                            color:
                              pct !== null
                                ? pct >= 45
                                  ? "#ffffff"
                                  : "#c7d2fe"
                                : "#475569",
                          }}
                        >
                          {pct !== null ? `${pct}%` : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {cohorts.length <= 1 && (
            <p className="text-[11px] text-slate-400">
              Tracking started recently — additional cohort rows (W1–W7) will fill automatically as visitors return across future weeks.
            </p>
          )}
        </div>
      )}
    </ChartCard>
  );
}

export function ScrollDepthChart({
  scrollByPage,
}: {
  scrollByPage: ScrollPageItem[];
}) {
  const chartData = useMemo(
    () =>
      scrollByPage.slice(0, 7).map((item) => {
        const pv = Math.max(item.pageviews, 1);
        return {
          path: item.path,
          avgMaxScroll: item.avgMaxScroll,
          avgActiveSec: Math.round(item.avgActiveMs / 1000),
          r25: Math.min(100, Math.round((item.reach25 / pv) * 100)),
          r50: Math.min(100, Math.round((item.reach50 / pv) * 100)),
          r75: Math.min(100, Math.round((item.reach75 / pv) * 100)),
          r100: Math.min(100, Math.round((item.reach100 / pv) * 100)),
          pageviews: item.pageviews,
        };
      }),
    [scrollByPage],
  );

  return (
    <ChartCard
      title="Scroll Depth & Page Engagement"
      subtitle="Average scroll reach (%) and active dwell time across top routes"
      icon={<ScrollText className="h-4 w-4" aria-hidden="true" />}
      iconColor="#0ea5e9"
    >
      {chartData.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-xs text-slate-500">
          No scroll depth telemetry recorded yet.
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(148, 163, 184, 0.1)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  domain={[0, 100]}
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => `${v}%`}
                />
                <YAxis
                  type="category"
                  dataKey="path"
                  width={125}
                  stroke="#94a3b8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(val: string) =>
                    val.length > 17 ? `${val.slice(0, 16)}…` : val
                  }
                />
                <Tooltip
                  cursor={{ fill: "rgba(148, 163, 184, 0.06)" }}
                  content={
                    <ChartTooltipContent
                      valueFormatter={(val) => `${val}%`}
                    />
                  }
                />
                <Bar
                  dataKey="avgMaxScroll"
                  name="Avg Max Scroll"
                  fill="#22d3ee"
                  radius={[0, 6, 6, 0]}
                  barSize={16}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2">
            {chartData.map((row) => (
              <div
                key={row.path}
                className="rounded-xl border border-slate-800/80 bg-slate-900/45 px-3 py-2 text-xs"
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <code className="truncate font-mono text-indigo-300">
                    {row.path}
                  </code>
                  <span className="shrink-0 tabular-nums text-slate-400">
                    <strong className="text-white">{row.avgMaxScroll}%</strong>{" "}
                    scroll • {row.avgActiveSec}s active
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5 text-[10px] tabular-nums">
                  {[
                    { label: "25%", val: row.r25, badge: MUTED_BADGE_STYLES.indigo },
                    { label: "50%", val: row.r50, badge: MUTED_BADGE_STYLES.secondary },
                    { label: "75%", val: row.r75, badge: MUTED_BADGE_STYLES.success },
                    { label: "100%", val: row.r100, badge: MUTED_BADGE_STYLES.warning },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-md border px-1.5 py-0.5 text-center font-medium"
                      style={{
                        backgroundColor: m.badge.bgcolor,
                        borderColor: m.badge.borderColor,
                        color: m.badge.color,
                      }}
                    >
                      {m.label}: {m.val}%
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
