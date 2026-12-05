"use client";

import { useDashboardSummary } from "@/hooks/useDashboardContext";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";

export default function ClicksPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(10000);
  const topClicks = summary?.topClicks ?? [];
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems,
    setPage,
    setPageSize,
  } = useClientPagination(topClicks, 25);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-zinc-200">
          Everywhere Users Clicked
        </h2>
        {totalItems > 0 && (
          <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-300">
            {totalItems.toLocaleString()}
          </span>
        )}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Click tracking table"
        className="table-wrapper overflow-x-auto"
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
            {loading && !summary ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : totalItems === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-zinc-500">
                  No click events recorded yet.
                </td>
              </tr>
            ) : (
              paginatedItems.map((click, idx) => (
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

      <TablePagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        itemLabel="elements"
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </section>
  );
}
