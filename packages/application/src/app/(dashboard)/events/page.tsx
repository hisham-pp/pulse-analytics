"use client";

import { useMemo, useState } from "react";
import { useDashboardContext } from "@/hooks/useDashboardContext";
import { BrowserIcon, CountryFlag } from "@/components/AnalyticsIcons";
import {
  buildSpecialEventMap,
  SpecialEventBadge,
} from "@/components/SpecialEventBadge";
import { TablePagination } from "@/components/TablePagination";
import {
  useGetAnalyticsEventsQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

export default function EventsPage() {
  const { selectedAppId, range, filters } = useDashboardContext();
  const [onlyCustom, setOnlyCustom] = useState(false);
  const [pageSize, setPageSize] = useState(25);

  const scopeKey = JSON.stringify([
    selectedAppId,
    range,
    filters,
    onlyCustom,
    pageSize,
  ]);
  const [pageState, setPageState] = useState({ scopeKey, page: 1 });
  const requestedPage = pageState.scopeKey === scopeKey ? pageState.page : 1;

  const {
    data,
    isLoading: loading,
    isFetching,
  } = useGetAnalyticsEventsQuery(
    {
      appId: selectedAppId,
      range,
      country: filters.country,
      browser: filters.browser,
      os: filters.os,
      device: filters.device,
      utmSource: filters.utmSource,
      path: filters.path,
      referrer: filters.referrer,
      eventName: filters.eventName,
      onlyCustom,
      page: requestedPage,
      pageSize,
    },
    {
      skip: !selectedAppId,
      pollingInterval: 5000,
      skipPollingIfUnfocused: true,
    },
  );

  const { data: specialEvents = [] } = useGetSpecialEventsQuery(selectedAppId, {
    skip: !selectedAppId,
  });

  const specialEventMap = useMemo(
    () => buildSpecialEventMap(specialEvents),
    [specialEvents],
  );

  const events = data?.events ?? [];
  const total = data?.total ?? 0;
  const currentPage = data?.page ?? requestedPage;

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-zinc-200">
            Recent Events
          </h2>
          {total > 0 && (
            <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-300">
              {total.toLocaleString()}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setOnlyCustom(false)}
              aria-pressed={!onlyCustom}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                !onlyCustom
                  ? "bg-zinc-800 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              All Events
            </button>
            <button
              type="button"
              onClick={() => setOnlyCustom(true)}
              aria-pressed={onlyCustom}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                onlyCustom
                  ? "bg-indigo-500/20 text-indigo-300"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Special Events Only
            </button>
          </div>
          {isFetching && (
            <div className="flex items-center gap-1.5 text-xs text-zinc-500">
              <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
              <span>Live</span>
            </div>
          )}
        </div>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Recent events table"
        className="table-wrapper overflow-x-auto"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="py-2.5 pr-4 font-medium">Time</th>
              <th className="py-2.5 pr-4 font-medium">Type</th>
              <th className="py-2.5 pr-4 font-medium">Path</th>
              <th className="py-2.5 pr-4 font-medium">Detail</th>
              <th className="py-2.5 pr-4 font-medium">Country</th>
              <th className="py-2.5 pr-4 font-medium">Browser</th>
              <th className="py-2.5 font-medium">Visitor / User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {loading && !data ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : events.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-zinc-500">
                  {onlyCustom
                    ? "No special/custom events recorded in this range yet."
                    : "No events recorded yet."}
                </td>
              </tr>
            ) : (
              events.map((ev) => {
                const specialDef =
                  ev.event_type === "custom" && ev.event_name
                    ? specialEventMap.get(ev.event_name)
                    : undefined;
                const propEntries = ev.props ? Object.entries(ev.props) : [];

                return (
                  <tr key={ev.id}>
                    <td className="whitespace-nowrap py-2.5 pr-4 tabular-nums text-zinc-400">
                      {new Date(ev.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      {ev.event_type === "custom" && ev.event_name ? (
                        <SpecialEventBadge
                          definition={specialDef}
                          eventName={ev.event_name}
                          compact
                          showKey={false}
                        />
                      ) : (
                        <span
                          className={`rounded px-1.5 py-0.5 font-medium ${
                            ev.event_type === "click"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : ev.event_type === "pageview"
                                ? "bg-indigo-500/15 text-indigo-300"
                                : "bg-amber-500/15 text-amber-300"
                          }`}
                        >
                          {ev.event_type}
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-zinc-200">
                      {ev.path}
                    </td>
                    <td className="max-w-xs truncate py-2.5 pr-4 text-zinc-400">
                      {ev.event_type === "click" ? (
                        `${ev.click_tag ?? ""} "${ev.click_text ?? ""}"`
                      ) : ev.event_type === "custom" ? (
                        <span className="inline-flex items-center gap-1.5">
                          <code className="text-[11px] text-indigo-300">
                            {ev.event_name}
                          </code>
                          {propEntries.length > 0 && (
                            <span className="truncate text-[11px] text-zinc-500">
                              {propEntries
                                .slice(0, 3)
                                .map(([k, v]) => `${k}=${String(v)}`)
                                .join(", ")}
                            </span>
                          )}
                        </span>
                      ) : (
                        ev.event_name || ev.title || "-"
                      )}
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-300">
                      <CountryFlag country={ev.country} />
                    </td>
                    <td className="py-2.5 pr-4 text-zinc-300">
                      <BrowserIcon browser={ev.browser} showName />
                    </td>
                    <td className="max-w-[140px] truncate py-2.5 font-mono text-zinc-400">
                      {ev.user_email || ev.user_id || ev.visitor_id}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <TablePagination
        page={currentPage}
        pageSize={pageSize}
        totalItems={total}
        itemLabel="events"
        onPageChange={(nextPage) => setPageState({ scopeKey, page: nextPage })}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize);
          setPageState({ scopeKey, page: 1 });
        }}
      />
    </section>
  );
}
