"use client";

import { useMemo } from "react";
import { Download, ExternalLink, MousePointerClick, Tags } from "lucide-react";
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
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import { ChartCard, ChartTooltipContent } from "@/components/charts/ChartCard";
import {
  MUTED_BADGE_STYLES,
  MUTED_ICON_COLORS,
} from "@/components/theme/mutedColors";

const TAG_PALETTE = [
  "#818cf8",
  "#22d3ee",
  "#10b981",
  "#f59e0b",
  "#c084fc",
  "#f43f5e",
];

export default function ClicksPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(15000);
  const topClicks = useMemo(() => summary?.topClicks ?? [], [summary?.topClicks]);
  const outboundAndDownloads = useMemo(
    () => summary?.outboundAndDownloads ?? [],
    [summary?.outboundAndDownloads],
  );

  const {
    page,
    pageSize,
    totalItems,
    paginatedItems,
    setPage,
    setPageSize,
  } = useClientPagination(topClicks, 25);

  const chartBars = useMemo(
    () =>
      topClicks.slice(0, 8).map((c) => ({
        label:
          c.text && c.text !== "(no text)"
            ? c.text.slice(0, 20)
            : `<${c.tag}> ${c.path}`,
        clicks: c.count,
        visitors: c.uniqueVisitors,
      })),
    [topClicks],
  );

  const tagSlices = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of topClicks) {
      const tag = `<${c.tag}>`;
      map.set(tag, (map.get(tag) ?? 0) + c.count);
    }
    return Array.from(map.entries())
      .map(([name, value], idx) => ({
        name,
        value,
        color: TAG_PALETTE[idx % TAG_PALETTE.length],
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [topClicks]);

  return (
    <div className="space-y-6">
      {/* Click Visual Diagrams */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <ChartCard
          title="Most Clicked Elements"
          subtitle="Click volume vs unique visitors across top interactive targets"
          icon={<MousePointerClick className="h-4 w-4" aria-hidden="true" />}
          iconColor="#818cf8"
        >
          {chartBars.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-500">
              No click telemetry recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={chartBars}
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
                    dataKey="label"
                    width={130}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148, 163, 184, 0.06)" }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar
                    dataKey="clicks"
                    name="Clicks"
                    fill="#818cf8"
                    radius={[0, 5, 5, 0]}
                    barSize={11}
                  />
                  <Bar
                    dataKey="visitors"
                    name="Unique Visitors"
                    fill="#22d3ee"
                    radius={[0, 5, 5, 0]}
                    barSize={11}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <ChartCard
          title="HTML Element Tag Share & Outbound"
          subtitle="Target tag distribution plus external links & file downloads"
          icon={<Tags className="h-4 w-4" aria-hidden="true" />}
          iconColor="#22d3ee"
        >
          <div className="space-y-4">
            {tagSlices.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No tag distribution recorded yet.
              </p>
            ) : (
              <div className="grid items-center gap-3 sm:grid-cols-[140px_1fr]">
                <div className="mx-auto h-36 w-36">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={tagSlices}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={38}
                        outerRadius={58}
                        paddingAngle={3}
                        stroke="rgba(6, 9, 17, 0.85)"
                        strokeWidth={2}
                      >
                        {tagSlices.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <ul className="space-y-1.5 text-xs">
                  {tagSlices.map((t) => (
                    <li
                      key={t.name}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/70 bg-slate-900/45 px-2.5 py-1.5"
                    >
                      <span className="flex items-center gap-2 font-mono text-slate-200">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: t.color }}
                        />
                        {t.name}
                      </span>
                      <span className="font-semibold tabular-nums text-white">
                        {t.value.toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {outboundAndDownloads.length > 0 && (
              <div className="border-t border-slate-800/80 pt-3">
                <h3 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Outbound Links &amp; Downloads ({outboundAndDownloads.length})
                </h3>
                <ul className="space-y-1.5">
                  {outboundAndDownloads.slice(0, 4).map((item, idx) => (
                    <li
                      key={`${item.kind}-${item.href}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/70 bg-slate-900/40 px-2.5 py-1.5 text-xs"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        {item.kind === "download" ? (
                          <Download
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: MUTED_ICON_COLORS.warning }}
                            aria-hidden="true"
                          />
                        ) : (
                          <ExternalLink
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: MUTED_ICON_COLORS.secondary }}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate font-mono text-[11px] text-slate-200">
                          {item.href || item.text}
                        </span>
                      </span>
                      <span className="shrink-0 font-semibold tabular-nums text-white">
                        {item.count}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </ChartCard>
      </div>

      {/* Paginated Elements Table */}
      <section className="pulse-card p-5">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-sm font-semibold text-white">
            Everywhere Users Clicked
          </h2>
          {totalItems > 0 && (
            <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-300">
              {totalItems.toLocaleString()}
            </span>
          )}
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Click tracking table"
          className="responsive-table-wrapper overflow-x-auto"
        >
          <table className="responsive-table w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Element
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Text / Label
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Page Path
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Selector
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Clicks
                </th>
                <th scope="col" className="py-2.5 text-right font-medium">
                  Visitors
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading && !summary ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : totalItems === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No click events recorded yet.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((click, idx) => (
                  <tr
                    key={`${click.path}-${click.selector}-${idx}`}
                    className="hover:bg-slate-800/35"
                  >
                    <th scope="row" className="py-2.5 pr-4 font-normal">
                      <span
                        className="rounded-md border px-1.5 py-0.5 font-mono text-[11px]"
                        style={{
                          backgroundColor: MUTED_BADGE_STYLES.indigo.bgcolor,
                          borderColor: MUTED_BADGE_STYLES.indigo.borderColor,
                          color: MUTED_BADGE_STYLES.indigo.color,
                        }}
                      >
                        &lt;{click.tag}&gt;
                      </span>
                    </th>
                    <td
                      data-label="Text"
                      className="max-w-xs truncate py-2.5 pr-4 font-medium text-slate-200"
                    >
                      {click.text}
                    </td>
                    <td
                      data-label="Path"
                      className="py-2.5 pr-4 font-mono text-slate-400"
                    >
                      {click.path}
                    </td>
                    <td
                      data-label="Selector"
                      className="max-w-xs truncate py-2.5 pr-4 font-mono text-slate-500"
                    >
                      {click.selector}
                    </td>
                    <td
                      data-label="Clicks"
                      className="py-2.5 pr-4 text-right font-semibold tabular-nums text-white"
                    >
                      {click.count.toLocaleString()}
                    </td>
                    <td
                      data-label="Visitors"
                      className="py-2.5 text-right tabular-nums text-slate-400"
                    >
                      {click.uniqueVisitors.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          page={page}
          pageSize={pageSize}
          totalItems={totalItems}
          itemLabel="elements"
          onPageChange={setPage}
          onPageSizeChange={setPageSize}
        />
      </section>
    </div>
  );
}
