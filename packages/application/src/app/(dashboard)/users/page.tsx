"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import {
  BrowserIcon,
  CountryFlag,
  DeviceIcon,
  OsIcon,
} from "@/components/AnalyticsIcons";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";

export default function UsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { data: summary, isLoading: loading } = useDashboardSummary(10000);
  const users = summary?.users ?? [];
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems,
    setPage,
    setPageSize,
  } = useClientPagination(users, 25);

  const openUserDrawer = (identity: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("visitor", identity);
    router.push(`/users?${params.toString()}`, { scroll: false });
  };

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-zinc-200">
          Visitors & Identified Users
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
        aria-label="Visitors and users table"
        className="table-wrapper overflow-x-auto"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="py-2.5 pr-4 font-medium">User / Visitor ID</th>
              <th className="py-2.5 pr-4 font-medium">Country</th>
              <th className="py-2.5 pr-4 font-medium">Browser / OS</th>
              <th className="py-2.5 pr-4 font-medium">Device</th>
              <th className="py-2.5 pr-4 text-right font-medium">Views</th>
              <th className="py-2.5 pr-4 text-right font-medium">Clicks</th>
              <th className="py-2.5 pr-4 text-right font-medium">Sessions</th>
              <th className="py-2.5 text-right font-medium">Last Seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {loading && !summary ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : totalItems === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-zinc-500">
                  No visitors recorded yet.
                </td>
              </tr>
            ) : (
              paginatedItems.map((u) => (
                <tr
                  key={u.identity}
                  onClick={() => openUserDrawer(u.identity)}
                  className="cursor-pointer hover:bg-zinc-800/50 transition"
                >
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          u.isIdentified ? "bg-emerald-400" : "bg-zinc-600"
                        }`}
                      />
                      <span className="font-mono text-zinc-200">
                        {u.userEmail || u.identity}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-300">
                    <CountryFlag country={u.country} />
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-300">
                    <span className="inline-flex items-center gap-2">
                      <BrowserIcon browser={u.browser} showName />
                      <span className="text-zinc-600">/</span>
                      <OsIcon os={u.os} showName />
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 capitalize text-zinc-400">
                    <DeviceIcon device={u.deviceType} showName />
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-white">
                    {u.pageviews}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-300">
                    {u.clicks}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-400">
                    {u.sessions}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-zinc-400">
                    {new Date(u.lastSeen).toLocaleString()}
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
        itemLabel="visitors"
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
    </section>
  );
}
