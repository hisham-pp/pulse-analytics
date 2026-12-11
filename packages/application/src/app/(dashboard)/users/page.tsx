"use client";

import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Globe, MonitorCheck, Repeat, Users } from "lucide-react";
import {
  buildScopedSearchParams,
  useDashboardSummary,
} from "@/hooks/useDashboardContext";
import {
  BrowserIcon,
  CountryFlag,
  DeviceIcon,
  OsIcon,
  formatCountryName,
} from "@/components/AnalyticsIcons";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";
import { StatsCard } from "@/components/StatsCard";

export default function UsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedAppId, data: summary, isLoading: loading } = useDashboardSummary(15000);
  const users = useMemo(() => summary?.users ?? [], [summary?.users]);
  const {
    page,
    pageSize,
    totalItems,
    paginatedItems,
    setPage,
    setPageSize,
  } = useClientPagination(users, 25);

  const openUserDrawer = (identity: string) => {
    const params = buildScopedSearchParams(searchParams, selectedAppId);
    params.set("visitor", identity);
    router.push(`/users?${params.toString()}`, { scroll: false });
  };

  const returningCount = useMemo(
    () => users.filter((u) => u.isReturning).length,
    [users],
  );
  const identifiedCount = useMemo(
    () => users.filter((u) => u.isIdentified).length,
    [users],
  );
  const topCountry = summary?.countries?.[0]?.label;

  return (
    <div className="space-y-6">
      {/* Audience Quick Summary Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatsCard
          label="Total Visitors"
          value={totalItems.toLocaleString()}
          icon={<Users className="h-4 w-4" />}
          iconColor={MUTED_ICON_COLORS.indigo}
        />
        <StatsCard
          label="Identified Users"
          value={identifiedCount.toLocaleString()}
          icon={<MonitorCheck className="h-4 w-4" />}
          iconColor={MUTED_ICON_COLORS.success}
        />
        <StatsCard
          label="Returning Visitors"
          value={returningCount.toLocaleString()}
          icon={<Repeat className="h-4 w-4" />}
          iconColor={MUTED_ICON_COLORS.secondary}
        />
        <StatsCard
          label="Top Country"
          value={topCountry ? formatCountryName(topCountry) : "—"}
          icon={<Globe className="h-4 w-4" />}
          iconColor={MUTED_ICON_COLORS.warning}
          variant="truncate"
        />
      </section>

      <section className="pulse-card p-5">
        <div className="mb-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white">
              Visitors &amp; Identified Users
            </h2>
            {totalItems > 0 && (
              <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-300">
                {totalItems.toLocaleString()}
              </span>
            )}
          </div>
          <span className="text-[11px] text-slate-400">
            Click any row for timeline
          </span>
        </div>
        <div
          tabIndex={0}
          role="region"
          aria-label="Visitors and users table"
          className="responsive-table-wrapper overflow-x-auto"
        >
          <table className="responsive-table w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  User / Visitor ID
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Country
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Browser / OS
                </th>
                <th scope="col" className="py-2.5 pr-4 font-medium">
                  Device
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Views
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Clicks
                </th>
                <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                  Sessions
                </th>
                <th scope="col" className="py-2.5 text-right font-medium">
                  Last Seen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {loading && !summary ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    Loading...
                  </td>
                </tr>
              ) : totalItems === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No visitors recorded yet.
                  </td>
                </tr>
              ) : (
                paginatedItems.map((u) => (
                  <tr
                    key={u.identity}
                    onClick={() => openUserDrawer(u.identity)}
                    className="cursor-pointer transition hover:bg-slate-800/40"
                  >
                    <th scope="row" className="py-2.5 pr-4 font-normal">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className={`h-2 w-2 shrink-0 rounded-full ${
                            u.isIdentified ? "bg-emerald-400" : "bg-slate-500"
                          }`}
                        />
                        <span className="max-w-[200px] truncate font-mono text-slate-200 sm:max-w-[240px]">
                          {u.userEmail || u.identity}
                        </span>
                      </div>
                    </th>
                    <td data-label="Country" className="py-2.5 pr-4 text-slate-300">
                      <CountryFlag country={u.country} />
                    </td>
                    <td data-label="Browser / OS" className="py-2.5 pr-4 text-slate-300">
                      <span className="inline-flex items-center gap-2">
                        <BrowserIcon browser={u.browser} showName />
                        <span className="text-slate-600">/</span>
                        <OsIcon os={u.os} showName />
                      </span>
                    </td>
                    <td
                      data-label="Device"
                      className="py-2.5 pr-4 capitalize text-slate-400"
                    >
                      <DeviceIcon device={u.deviceType} showName />
                    </td>
                    <td
                      data-label="Views"
                      className="py-2.5 pr-4 text-right font-semibold tabular-nums text-white"
                    >
                      {u.pageviews}
                    </td>
                    <td
                      data-label="Clicks"
                      className="py-2.5 pr-4 text-right tabular-nums text-slate-300"
                    >
                      {u.clicks}
                    </td>
                    <td
                      data-label="Sessions"
                      className="py-2.5 pr-4 text-right tabular-nums text-slate-400"
                    >
                      {u.sessions}
                    </td>
                    <td
                      data-label="Last Seen"
                      className="whitespace-nowrap py-2.5 text-right tabular-nums text-slate-400"
                    >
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
    </div>
  );
}
