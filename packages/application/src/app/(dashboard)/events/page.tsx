"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  buildScopedSearchParams,
  useDashboardContext,
} from "@/hooks/useDashboardContext";
import { BrowserIcon, CountryFlag } from "@/components/AnalyticsIcons";
import {
  buildSpecialEventMap,
  SpecialEventBadge,
} from "@/components/SpecialEventBadge";
import { TablePagination } from "@/components/TablePagination";
import { CoreChip, CoreIcon, CoreTabs } from "@/components/core";
import { MUTED_BADGE_STYLES } from "@/components/theme/mutedColors";
import {
  useGetAnalyticsEventsQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

export default function EventsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
      eventType: filters.eventType,
      onlyCustom,
      page: requestedPage,
      pageSize,
    },
    {
      skip: !selectedAppId,
      pollingInterval: 8000,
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

  function openVisitorTimeline(identity: string) {
    const params = buildScopedSearchParams(searchParams, selectedAppId);
    params.set("visitor", identity);
    router.push(`/events?${params.toString()}`, { scroll: false });
  }

  return (
    <section className="pulse-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-sm font-semibold text-white">Recent Events</h2>
          {total > 0 ? (
            <span className="rounded-full border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-[11px] font-medium tabular-nums text-zinc-300">
              {total.toLocaleString()}
            </span>
          ) : null}
          <CoreChip
            size="small"
            variant="outlined"
            color="success"
            icon={<CoreIcon name="sync" size="inherit" spin={isFetching} />}
            label="Live"
            sx={{
              opacity: isFetching ? 1 : 0.72,
              transition: "opacity 150ms ease",
              "@media (prefers-reduced-motion: reduce)": {
                transition: "none",
              },
            }}
          />
        </div>
        <CoreTabs
          variant="pill"
          value={onlyCustom ? "custom" : "all"}
          onChange={(next) => setOnlyCustom(next === "custom")}
          ariaLabel="Event filter"
          options={[
            { value: "all", label: "All Events" },
            { value: "custom", label: "Special Events Only" },
          ]}
        />
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Recent events table"
        className="responsive-table-wrapper overflow-x-auto"
      >
        <table className="responsive-table w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Time
              </th>
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Type
              </th>
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Path
              </th>
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Detail
              </th>
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Country
              </th>
              <th scope="col" className="py-2.5 pr-4 font-medium">
                Browser
              </th>
              <th scope="col" className="py-2.5 font-medium">
                Visitor / User
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {loading && !data ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
                  Loading...
                </td>
              </tr>
            ) : events.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-slate-500">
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
                const actorId = ev.user_id || ev.visitor_id;

                return (
                  <tr key={ev.id} className="hover:bg-slate-800/30">
                    <th
                      scope="row"
                      className="whitespace-nowrap py-2.5 pr-4 font-normal tabular-nums text-slate-400"
                    >
                      {new Date(ev.created_at).toLocaleString()}
                    </th>
                    <td data-label="Type" className="py-2.5 pr-4">
                      {ev.event_type === "custom" && ev.event_name ? (
                        <SpecialEventBadge
                          definition={specialDef}
                          eventName={ev.event_name}
                          compact
                          showKey={false}
                        />
                      ) : (
                        (() => {
                          const badgeStyle =
                            ev.event_type === "click"
                              ? MUTED_BADGE_STYLES.success
                              : ev.event_type === "pageview"
                                ? MUTED_BADGE_STYLES.indigo
                                : MUTED_BADGE_STYLES.warning;
                          return (
                            <span
                              className="whitespace-nowrap rounded-md border px-1.5 py-0.5 font-medium"
                              style={{
                                backgroundColor: badgeStyle.bgcolor,
                                borderColor: badgeStyle.borderColor,
                                color: badgeStyle.color,
                              }}
                            >
                              {ev.event_type}
                            </span>
                          );
                        })()
                      )}
                    </td>
                    <td
                      data-label="Path"
                      className="py-2.5 pr-4 font-mono text-slate-200"
                    >
                      {ev.path}
                    </td>
                    <td
                      data-label="Detail"
                      className="max-w-xs truncate py-2.5 pr-4 text-slate-400"
                    >
                      {ev.event_type === "click" ? (
                        `${ev.click_tag ?? ""} "${ev.click_text ?? ""}"`
                      ) : ev.event_type === "custom" ? (
                        <span className="inline-flex items-center gap-1.5">
                          <code className="text-[11px] text-indigo-300">
                            {ev.event_name}
                          </code>
                          {propEntries.length > 0 && (
                            <span className="truncate text-[11px] text-slate-500">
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
                    <td data-label="Country" className="py-2.5 pr-4 text-slate-300">
                      <CountryFlag country={ev.country} />
                    </td>
                    <td data-label="Browser" className="py-2.5 pr-4 text-slate-300">
                      <BrowserIcon browser={ev.browser} showName />
                    </td>
                    <td data-label="Visitor" className="max-w-[160px] py-2.5">
                      <button
                        type="button"
                        onClick={() => openVisitorTimeline(actorId)}
                        className="block max-w-full truncate font-mono text-indigo-300 hover:underline"
                      >
                        {ev.user_email || actorId}
                      </button>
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
