"use client";

import { AlertTriangle, MousePointer2 } from "lucide-react";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import {
  MUTED_BADGE_STYLES,
  MUTED_ICON_COLORS,
} from "@/components/theme/mutedColors";
import type { FrictionItem } from "@/lib/types";

interface Props {
  items: FrictionItem[];
  selectedItem?: FrictionItem | null;
  onViewDetails?: (item: FrictionItem) => void;
}

export function isSameFrictionItem(
  a: FrictionItem | null | undefined,
  b: FrictionItem | null | undefined,
): boolean {
  return Boolean(
    a && b && a.signal === b.signal && a.path === b.path && a.selector === b.selector,
  );
}

export function FrictionTable({ items, selectedItem, onViewDetails }: Props) {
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
          <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-300">
            {totalItems.toLocaleString()}
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          Click a selector or row to inspect details
        </span>
      </div>

      <div
        tabIndex={0}
        role="region"
        aria-label="Friction signals table"
        className="responsive-table-wrapper overflow-x-auto"
      >
        <table className="responsive-table w-full min-w-[940px] table-fixed text-xs">
          <thead className="border-b border-slate-800 text-slate-400">
            <tr>
              <th scope="col" className="w-[132px] px-3 py-3 text-left font-medium">
                Signal
              </th>
              <th scope="col" className="w-[190px] px-3 py-3 text-left font-medium">
                Element
              </th>
              <th scope="col" className="px-3 py-3 text-left font-medium">
                Selector
              </th>
              <th scope="col" className="w-[170px] px-3 py-3 text-left font-medium">
                Page
              </th>
              <th scope="col" className="w-[80px] px-3 py-3 text-right font-medium">
                Count
              </th>
              <th scope="col" className="w-[85px] px-3 py-3 text-right font-medium">
                Visitors
              </th>
              <th scope="col" className="w-[105px] px-3 py-3 text-right font-medium">
                Last Seen
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {paginatedItems.map((item, idx) => {
              const isSelected = isSameFrictionItem(selectedItem, item);
              return (
                <tr
                  key={`${item.signal}-${item.path}-${item.selector}-${idx}`}
                  className={`transition ${
                    onViewDetails ? "cursor-pointer hover:bg-slate-800/40" : ""
                  } ${isSelected ? "bg-indigo-500/10" : ""}`}
                  onClick={() => onViewDetails?.(item)}
                >
                  <th scope="row" className="px-3 py-3 text-left font-normal">
                    <div className="flex items-center gap-2">
                      {item.signal === "rage_click" ? (
                        <>
                          <MousePointer2
                            className="h-4 w-4 shrink-0"
                            style={{ color: MUTED_ICON_COLORS.rose }}
                            aria-hidden="true"
                          />
                          <span
                            className="whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor: MUTED_BADGE_STYLES.rose.bgcolor,
                              borderColor: MUTED_BADGE_STYLES.rose.borderColor,
                              color: MUTED_BADGE_STYLES.rose.color,
                            }}
                          >
                            Rage Click
                          </span>
                        </>
                      ) : (
                        <>
                          <MousePointer2
                            className="h-4 w-4 shrink-0"
                            style={{ color: MUTED_ICON_COLORS.warning }}
                            aria-hidden="true"
                          />
                          <span
                            className="whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                            style={{
                              backgroundColor:
                                MUTED_BADGE_STYLES.warning.bgcolor,
                              borderColor:
                                MUTED_BADGE_STYLES.warning.borderColor,
                              color: MUTED_BADGE_STYLES.warning.color,
                            }}
                          >
                            Dead Click
                          </span>
                        </>
                      )}
                    </div>
                  </th>
                  <td data-label="Element" className="px-3 py-3">
                    <div className="truncate font-medium text-slate-200">
                      &lt;{item.tag}&gt;
                    </div>
                    {item.text ? (
                      <div className="mt-0.5 truncate text-[11px] text-slate-500">
                        &quot;{item.text}&quot;
                      </div>
                    ) : null}
                  </td>
                  <td data-label="Selector" className="px-3 py-3">
                    {onViewDetails ? (
                      <button
                        type="button"
                        aria-expanded={isSelected}
                        aria-label={`Inspect ${item.selector}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewDetails(item);
                        }}
                        className="block w-full min-w-0 min-h-6 cursor-pointer truncate rounded px-1 py-0.5 text-left font-mono text-[11px] text-purple-300 transition hover:bg-purple-500/10 hover:text-purple-200 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-400"
                      >
                        <code className="font-mono">{item.selector}</code>
                      </button>
                    ) : (
                      <code className="block w-full min-w-0 truncate font-mono text-[11px] text-purple-300">
                        {item.selector}
                      </code>
                    )}
                  </td>
                  <td data-label="Page" className="px-3 py-3">
                    <code className="block w-full min-w-0 truncate font-mono text-[11px] text-indigo-300">
                      {item.path}
                    </code>
                  </td>
                  <td
                    data-label="Count"
                    className="whitespace-nowrap px-3 py-3 text-right font-semibold tabular-nums text-white"
                  >
                    {item.count.toLocaleString()}
                  </td>
                  <td
                    data-label="Visitors"
                    className="whitespace-nowrap px-3 py-3 text-right tabular-nums text-slate-300"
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
              );
            })}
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
