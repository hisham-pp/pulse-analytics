"use client";

import { AlertTriangle, MousePointer2 } from "lucide-react";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import type { FrictionItem } from "@/lib/types";

interface Props {
  items: FrictionItem[];
  onViewDetails?: (item: FrictionItem) => void;
}

export function FrictionTable({ items, onViewDetails }: Props) {
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems,
    setPage,
    setPageSize,
  } = useClientPagination(items, 25);

  if (items.length === 0) {
    return (
      <div className="pulse-card p-12 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-slate-600" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-300">
          No friction signals detected
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Rage clicks and dead clicks will appear here when encountered
        </p>
      </div>
    );
  }

  return (
    <div className="pulse-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-white">
            Detected Friction Signals
          </h2>
          <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[11px] font-medium tabular-nums text-slate-200">
            {totalItems.toLocaleString()}
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Click a row to inspect details
        </span>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Friction signals table"
        className="responsive-table-wrapper overflow-x-auto"
      >
        <table className="responsive-table w-full text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th scope="col" className="px-3 py-3 text-left font-medium">
                Signal
              </th>
              <th scope="col" className="px-3 py-3 text-left font-medium">
                Element
              </th>
              <th scope="col" className="px-3 py-3 text-left font-medium">
                Selector
              </th>
              <th scope="col" className="px-3 py-3 text-left font-medium">
                Page
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Count
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Visitors
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Last Seen
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {paginatedItems.map((item, idx) => (
              <tr
                key={`${item.signal}-${item.path}-${item.selector}-${idx}`}
                className="cursor-pointer transition hover:bg-slate-800/40"
                onClick={() => onViewDetails?.(item)}
              >
                <th scope="row" className="px-3 py-3 text-left font-normal">
                  <div className="flex items-center gap-2">
                    {item.signal === "rage_click" ? (
                      <>
                        <MousePointer2
                          className="h-4 w-4 shrink-0 text-rose-400"
                          aria-hidden="true"
                        />
                        <span className="whitespace-nowrap rounded-full border border-rose-500/30 bg-rose-500/15 px-2.5 py-0.5 text-[11px] font-medium text-rose-300">
                          Rage Click
                        </span>
                      </>
                    ) : (
                      <>
                        <MousePointer2
                          className="h-4 w-4 shrink-0 text-amber-400"
                          aria-hidden="true"
                        />
                        <span className="whitespace-nowrap rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-medium text-amber-300">
                          Dead Click
                        </span>
                      </>
                    )}
                  </div>
                </th>
                <td data-label="Element" className="px-3 py-3">
                  <div className="font-medium text-slate-200">&lt;{item.tag}&gt;</div>
                  {item.text && (
                    <div className="mt-0.5 max-w-xs truncate text-[11px] text-slate-500">
                      &quot;{item.text}&quot;
                    </div>
                  )}
                </td>
                <td data-label="Selector" className="px-3 py-3">
                  <code className="max-w-xs truncate font-mono text-[11px] text-purple-300">
                    {item.selector}
                  </code>
                </td>
                <td data-label="Page" className="px-3 py-3">
                  <code className="font-mono text-[11px] text-indigo-300">
                    {item.path}
                  </code>
                </td>
                <td
                  data-label="Count"
                  className="px-3 py-3 text-right font-semibold tabular-nums text-white"
                >
                  {item.count.toLocaleString()}
                </td>
                <td
                  data-label="Visitors"
                  className="px-3 py-3 text-right tabular-nums text-slate-300"
                >
                  {item.uniqueVisitors.toLocaleString()}
                </td>
                <td
                  data-label="Last Seen"
                  className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-slate-400"
                >
                  {new Date(item.lastSeen).toLocaleDateString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <TablePagination
        page={page}
        pageSize={pageSize}
        totalItems={totalItems}
        itemLabel="signals"
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
