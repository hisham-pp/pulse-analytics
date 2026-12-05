"use client";

import { AlertTriangle, MousePointer2 } from "lucide-react";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";

interface FrictionItem {
  signal: "rage_click" | "dead_click";
  selector: string;
  tag: string;
  text: string;
  path: string;
  count: number;
  uniqueVisitors: number;
  lastSeen: string;
}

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
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-12 text-center">
        <AlertTriangle className="mx-auto h-12 w-12 text-zinc-600" />
        <p className="mt-3 text-sm text-zinc-400">No friction signals detected</p>
        <p className="mt-1 text-xs text-zinc-500">
          Rage clicks and dead clicks will appear here
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div
        tabIndex={0}
        role="region"
        aria-label="Friction signals table"
        className="overflow-x-auto"
      >
        <table className="w-full text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-900/80">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400">
                Signal
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400">
                Element
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400">
                Selector
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-zinc-400">
                Page
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400">
                Count
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400">
                Visitors
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-zinc-400">
                Last Seen
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800">
            {paginatedItems.map((item, idx) => (
              <tr
                key={`${item.signal}-${item.path}-${item.selector}-${idx}`}
                className="transition hover:bg-zinc-800/50 cursor-pointer"
                onClick={() => onViewDetails?.(item)}
              >
                <td className="px-4 py-3">
                  <div className="flex items-center gap-2">
                    {item.signal === "rage_click" ? (
                      <>
                        <MousePointer2 className="h-4 w-4 text-red-400" />
                        <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-400">
                          Rage Click
                        </span>
                      </>
                    ) : (
                      <>
                        <MousePointer2 className="h-4 w-4 text-yellow-400" />
                        <span className="rounded-full bg-yellow-500/15 px-2 py-0.5 text-xs font-medium text-yellow-400">
                          Dead Click
                        </span>
                      </>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div>
                    <div className="font-medium text-zinc-200">
                      {item.tag}
                    </div>
                    {item.text && (
                      <div className="mt-0.5 text-xs text-zinc-500 truncate max-w-xs">
                        &quot;{item.text}&quot;
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <code className="text-xs font-mono text-purple-300">
                    {item.selector}
                  </code>
                </td>
                <td className="px-4 py-3">
                  <code className="text-xs font-mono text-indigo-300">
                    {item.path}
                  </code>
                </td>
                <td className="px-4 py-3 text-right font-semibold text-zinc-200">
                  {item.count}
                </td>
                <td className="px-4 py-3 text-right text-zinc-400">
                  {item.uniqueVisitors}
                </td>
                <td className="px-4 py-3 text-right text-xs text-zinc-500">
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
