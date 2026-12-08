"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  Flame,
  MousePointer2,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildScopedSearchParams,
  useDashboardSummary,
} from "@/hooks/useDashboardContext";
import { FrictionTable } from "@/components/FrictionTable";
import { FrictionDetailDrawer } from "@/components/FrictionDetailDrawer";
import { ChartCard, ChartTooltipContent } from "@/components/charts/ChartCard";
import { MUTED_BADGE_STYLES } from "@/components/theme/mutedColors";
import type { FrictionItem } from "@/lib/types";

export default function FrictionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedAppId, data: summary, isLoading: loading } = useDashboardSummary(15000);
  const [drawerState, setDrawerState] = useState<{
    item: FrictionItem | null;
    open: boolean;
  }>({ item: null, open: false });

  const items = useMemo(
    () => summary?.frictionItems ?? [],
    [summary?.frictionItems],
  );

  const byRoute = useMemo(() => {
    const map = new Map<
      string,
      { path: string; rage: number; dead: number; total: number }
    >();
    for (const item of items) {
      const entry = map.get(item.path) ?? {
        path: item.path,
        rage: 0,
        dead: 0,
        total: 0,
      };
      if (item.signal === "rage_click") entry.rage += item.count;
      else entry.dead += item.count;
      entry.total += item.count;
      map.set(item.path, entry);
    }
    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 7);
  }, [items]);

  if (!summary) {
    return (
      <div className="pulse-card p-8 text-center">
        <p className="text-sm text-slate-400">
          {loading ? "Loading friction data..." : "No data available"}
        </p>
      </div>
    );
  }

  const totalFriction = summary.rageClickCount + summary.deadClickCount;
  const signalMix = [
    { name: "Rage Clicks", value: summary.rageClickCount, color: "#f43f5e" },
    { name: "Dead Clicks", value: summary.deadClickCount, color: "#f59e0b" },
  ].filter((s) => s.value > 0);

  function filterLiveStreamByPath(path: string, signal: FrictionItem["signal"]) {
    const params = buildScopedSearchParams(searchParams, selectedAppId);
    params.set("path", path);
    params.set("eventType", signal);
    setDrawerState((prev) => ({ ...prev, open: false }));
    router.push(`/events?${params.toString()}`);
  }

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="pulse-card pulse-card-interactive p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">
                Total Friction Signals
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-white">
                {totalFriction.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Across {items.length} UI targets
              </p>
            </div>
            <div
              className="rounded-xl border p-2.5"
              style={{
                backgroundColor: MUTED_BADGE_STYLES.indigo.bgcolor,
                borderColor: MUTED_BADGE_STYLES.indigo.borderColor,
                color: MUTED_BADGE_STYLES.indigo.color,
              }}
            >
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="pulse-card pulse-card-interactive p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">Rage Clicks</p>
              <p
                className="mt-2 text-3xl font-bold tabular-nums"
                style={{ color: MUTED_BADGE_STYLES.rose.color }}
              >
                {summary.rageClickCount.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Rapid repeated frustration clicks
              </p>
            </div>
            <div
              className="rounded-xl border p-2.5"
              style={{
                backgroundColor: MUTED_BADGE_STYLES.rose.bgcolor,
                borderColor: MUTED_BADGE_STYLES.rose.borderColor,
                color: MUTED_BADGE_STYLES.rose.color,
              }}
            >
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="pulse-card pulse-card-interactive p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">Dead Clicks</p>
              <p
                className="mt-2 text-3xl font-bold tabular-nums"
                style={{ color: MUTED_BADGE_STYLES.warning.color }}
              >
                {summary.deadClickCount.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Unresponsive non-interactive targets
              </p>
            </div>
            <div
              className="rounded-xl border p-2.5"
              style={{
                backgroundColor: MUTED_BADGE_STYLES.warning.bgcolor,
                borderColor: MUTED_BADGE_STYLES.warning.borderColor,
                color: MUTED_BADGE_STYLES.warning.color,
              }}
            >
              <MousePointer2 className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="pulse-card pulse-card-interactive p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">
                Runtime Errors
              </p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-white">
                {summary.errorCount.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Captured console exceptions
              </p>
            </div>
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-2.5 text-zinc-400">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* Friction Charts */}
      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <ChartCard
          title="Friction Hotspots by Route"
          subtitle="Rage vs dead click distribution across pages"
          icon={<Flame className="h-4 w-4" aria-hidden="true" />}
          iconColor="#f43f5e"
        >
          {byRoute.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-slate-500">
              No route friction detected yet.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={byRoute}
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
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="path"
                    width={130}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val: string) =>
                      val.length > 18 ? `${val.slice(0, 17)}…` : val
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148, 163, 184, 0.06)" }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar
                    dataKey="rage"
                    name="Rage Clicks"
                    stackId="friction"
                    fill="#f43f5e"
                    barSize={14}
                  />
                  <Bar
                    dataKey="dead"
                    name="Dead Clicks"
                    stackId="friction"
                    fill="#f59e0b"
                    radius={[0, 5, 5, 0]}
                    barSize={14}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="Friction Signal Ratio"
          subtitle="Share of rage vs dead click UX issues"
          icon={<AlertTriangle className="h-4 w-4" aria-hidden="true" />}
          iconColor="#f59e0b"
        >
          {signalMix.length === 0 ? (
            <div className="flex h-52 items-center justify-center text-xs text-slate-500">
              No friction signals recorded.
            </div>
          ) : (
            <div className="grid items-center gap-4 sm:grid-cols-[150px_1fr]">
              <div className="mx-auto h-40 w-40">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={signalMix}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={42}
                      outerRadius={62}
                      paddingAngle={4}
                      stroke="rgba(6, 9, 17, 0.85)"
                      strokeWidth={2}
                    >
                      {signalMix.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip content={<ChartTooltipContent />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {signalMix.map((s) => {
                  const pct =
                    totalFriction > 0
                      ? Math.round((s.value / totalFriction) * 100)
                      : 0;
                  return (
                    <li
                      key={s.name}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-900/50 px-3 py-2"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-200">
                        <span
                          aria-hidden="true"
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: s.color }}
                        />
                        {s.name}
                      </span>
                      <span className="tabular-nums text-slate-400">
                        <strong className="font-semibold text-white">
                          {pct}%
                        </strong>{" "}
                        ({s.value})
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Table */}
      <FrictionTable
        items={items}
        selectedItem={drawerState.open ? drawerState.item : null}
        onViewDetails={(item) => setDrawerState({ item, open: true })}
      />

      {/* Detail Inspector Drawer */}
      <FrictionDetailDrawer
        item={drawerState.item}
        open={drawerState.open}
        allItems={items}
        onSelectItem={(item) => setDrawerState({ item, open: true })}
        onClose={() => setDrawerState((prev) => ({ ...prev, open: false }))}
        onInspectLiveStream={filterLiveStreamByPath}
      />
    </div>
  );
}
