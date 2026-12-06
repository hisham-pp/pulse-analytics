"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  ExternalLink,
  Flame,
  MousePointer2,
  X,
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
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { FrictionTable } from "@/components/FrictionTable";
import { ChartCard, ChartTooltipContent } from "@/components/charts/ChartCard";
import type { FrictionItem } from "@/lib/types";

export default function FrictionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: summary, isLoading: loading } = useDashboardSummary(15000);
  const [selectedItem, setSelectedItem] = useState<FrictionItem | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogTitleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (selectedItem && !dialog.open) {
      dialog.showModal();
    } else if (!selectedItem && dialog.open) {
      dialog.close();
    }
  }, [selectedItem]);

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
    const params = new URLSearchParams(searchParams.toString());
    params.set("path", path);
    setSelectedItem(null);
    router.push(`/events?${params.toString()}&eventType=${signal}`);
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
            <div className="rounded-xl border border-indigo-400/25 bg-indigo-500/10 p-2.5 text-indigo-300">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="pulse-card pulse-card-interactive p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">Rage Clicks</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-rose-300">
                {summary.rageClickCount.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Rapid repeated frustration clicks
              </p>
            </div>
            <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 p-2.5 text-rose-300">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="pulse-card pulse-card-interactive p-5">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-slate-400">Dead Clicks</p>
              <p className="mt-2 text-3xl font-bold tabular-nums text-amber-300">
                {summary.deadClickCount.toLocaleString()}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Unresponsive non-interactive targets
              </p>
            </div>
            <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5 text-amber-300">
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
            <div className="rounded-xl border border-slate-700 bg-slate-800/70 p-2.5 text-slate-300">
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
          icon={<Flame className="h-4 w-4 text-rose-400" aria-hidden="true" />}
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
          icon={<AlertTriangle className="h-4 w-4 text-amber-400" aria-hidden="true" />}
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
        onViewDetails={(item) => setSelectedItem(item)}
      />

      {/* Detail Inspector Dialog */}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        {...({ closedby: "any" } as Record<string, unknown>)}
        onClose={() => setSelectedItem(null)}
        className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-2xl border border-slate-800 bg-[#0b1120] p-6 text-slate-100 shadow-2xl"
      >
        {selectedItem && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                    selectedItem.signal === "rage_click"
                      ? "border-rose-500/30 bg-rose-500/15 text-rose-300"
                      : "border-amber-500/30 bg-amber-500/15 text-amber-300"
                  }`}
                >
                  {selectedItem.signal === "rage_click"
                    ? "Rage Click"
                    : "Dead Click"}
                </span>
                <h2
                  id={dialogTitleId}
                  className="mt-2 text-base font-semibold text-white"
                >
                  &lt;{selectedItem.tag}&gt; on {selectedItem.path}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close friction details"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-xs">
              <div>
                <span className="text-slate-500">Element Text:</span>{" "}
                <span className="font-medium text-slate-200">
                  {selectedItem.text || "(none)"}
                </span>
              </div>
              <div>
                <span className="text-slate-500">CSS Selector:</span>
                <code className="mt-1 block break-all rounded-lg bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-purple-300">
                  {selectedItem.selector}
                </code>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
                <div className="rounded-lg bg-slate-900/70 p-2.5">
                  <div className="text-[10px] text-slate-500">Occurrences</div>
                  <div className="mt-0.5 text-sm font-bold text-white">
                    {selectedItem.count}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/70 p-2.5">
                  <div className="text-[10px] text-slate-500">Visitors</div>
                  <div className="mt-0.5 text-sm font-bold text-white">
                    {selectedItem.uniqueVisitors}
                  </div>
                </div>
                <div className="rounded-lg bg-slate-900/70 p-2.5">
                  <div className="text-[10px] text-slate-500">Last Seen</div>
                  <div className="mt-0.5 text-xs font-medium text-slate-200">
                    {new Date(selectedItem.lastSeen).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() =>
                  filterLiveStreamByPath(selectedItem.path, selectedItem.signal)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Inspect in Live Stream
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
