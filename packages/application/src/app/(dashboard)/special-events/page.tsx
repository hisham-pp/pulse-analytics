"use client";

import { useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Activity,
  Code2,
  Filter,
  Pencil,
  Plus,
  Sparkles,
  Target,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChartCard, ChartTooltipContent } from "@/components/charts/ChartCard";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";
import { SPECIAL_EVENT_CATEGORIES } from "@/lib/special-events";
import { SpecialEventBadge } from "@/components/SpecialEventBadge";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import {
  SpecialEventModal,
  type SpecialEventPrefill,
} from "@/components/SpecialEventModal";
import { SpecialEventSnippetModal } from "@/components/SpecialEventSnippetModal";
import {
  buildScopedSearchParams,
  useDashboardSummary,
} from "@/hooks/useDashboardContext";
import { canEditProject } from "@/lib/project-roles";
import type {
  CustomEventSummaryItem,
  SpecialEventDefinition,
} from "@/lib/types";
import {
  useDeleteSpecialEventMutation,
  useGetAppsQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

export default function SpecialEventsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    selectedAppId,
    range,
    data: summary,
    isLoading: loadingSummary,
  } = useDashboardSummary(10000);

  const { data: apps = [] } = useGetAppsQuery();
  const currentApp = useMemo(
    () => apps.find((a) => a.id === selectedAppId) ?? null,
    [apps, selectedAppId],
  );
  const canEdit = canEditProject(currentApp?.role);

  const { data: specialEvents = [], isLoading: loadingDefs } =
    useGetSpecialEventsQuery(selectedAppId, { skip: !selectedAppId });

  const [deleteSpecialEvent, { isLoading: deleting }] =
    useDeleteSpecialEventMutation();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] =
    useState<SpecialEventDefinition | null>(null);
  const [prefill, setPrefill] = useState<SpecialEventPrefill | null>(null);
  const [snippetEvent, setSnippetEvent] =
    useState<SpecialEventDefinition | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const statsByEventName = useMemo(() => {
    const map = new Map<string, CustomEventSummaryItem>();
    for (const item of summary?.customEvents ?? []) {
      map.set(item.eventName, item);
    }
    return map;
  }, [summary?.customEvents]);

  const unconfiguredEvents = useMemo(() => {
    const configuredKeys = new Set(specialEvents.map((ev) => ev.event_key));
    return (summary?.customEvents ?? []).filter(
      (item) => !configuredKeys.has(item.eventName),
    );
  }, [specialEvents, summary?.customEvents]);

  const goalCount = useMemo(
    () => specialEvents.filter((ev) => ev.is_goal).length,
    [specialEvents],
  );

  const categoryLabelMap = useMemo(
    () =>
      new Map<string, string>(
        SPECIAL_EVENT_CATEGORIES.map((c) => [c.value, c.label]),
      ),
    [],
  );

  const eventComparisonBars = useMemo(() => {
    return specialEvents
      .map((ev) => {
        const stats = statsByEventName.get(ev.event_key);
        return {
          name: ev.name,
          triggers: stats?.count ?? 0,
          visitors: stats?.uniqueVisitors ?? 0,
        };
      })
      .sort((a, b) => b.triggers - a.triggers)
      .slice(0, 8);
  }, [specialEvents, statsByEventName]);

  const {
    page,
    pageSize,
    totalItems,
    paginatedItems: paginatedSpecialEvents,
    setPage,
    setPageSize,
  } = useClientPagination(specialEvents, 25);

  if (!selectedAppId) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <Sparkles
          className="mx-auto mb-3 h-10 w-10"
          style={{ color: MUTED_ICON_COLORS.indigo }}
          aria-hidden="true"
        />
        <h1 className="text-lg font-semibold text-white">
          No application selected
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Select or register a project to configure special events with custom icons.
        </p>
      </div>
    );
  }

  function openCreateModal() {
    setEditingEvent(null);
    setPrefill(null);
    setModalOpen(true);
  }

  function openEditModal(ev: SpecialEventDefinition) {
    setPrefill(null);
    setEditingEvent(ev);
    setModalOpen(true);
  }

  function openPrefillModal(item: CustomEventSummaryItem) {
    setEditingEvent(null);
    setPrefill({
      eventKey: item.eventName,
      expectedProps: item.propKeys,
    });
    setModalOpen(true);
  }

  function filterLiveStreamByEvent(eventKey: string) {
    const params = buildScopedSearchParams(searchParams, selectedAppId);
    params.set("eventName", eventKey);
    router.push(`/events?${params.toString()}`);
  }

  async function handleConfirmDelete(id: string) {
    try {
      await deleteSpecialEvent({ id, appId: selectedAppId }).unwrap();
      setConfirmDeleteId(null);
    } catch (err) {
      console.error("Failed to delete special event:", err);
    }
  }

  const totalSessions = summary?.totalSessions ?? 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-white">
            Special Events &amp; Goals
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Configure custom event IDs for{" "}
            <span className="font-medium text-slate-200">
              {currentApp?.name ?? "this project"}
            </span>{" "}
            with Iconify icons, expected properties, and conversion goals.
          </p>
        </div>

        {canEdit ? (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Configure Special Event
          </button>
        ) : (
          <span className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400">
            Viewer access (read-only)
          </span>
        )}
      </div>

      {/* KPI Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="pulse-card pulse-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Configured Events</span>
            <Sparkles
              className="h-3.5 w-3.5"
              style={{ color: MUTED_ICON_COLORS.indigo }}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {specialEvents.length}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {goalCount} marked as conversion goal
          </p>
        </div>

        <div className="pulse-card pulse-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Special Triggers ({range})</span>
            <Zap
              className="h-3.5 w-3.5"
              style={{ color: MUTED_ICON_COLORS.warning }}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {(summary?.totalCustomEvents ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Across {(summary?.customEvents ?? []).length} distinct event IDs
          </p>
        </div>

        <div className="pulse-card pulse-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Unique Visitors</span>
            <Users
              className="h-3.5 w-3.5"
              style={{ color: MUTED_ICON_COLORS.secondary }}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {(summary?.uniqueCustomVisitors ?? 0).toLocaleString()}
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            Triggered at least 1 custom event
          </p>
        </div>

        <div className="pulse-card pulse-card-interactive p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Goal Conversion Rate</span>
            <Target
              className="h-3.5 w-3.5"
              style={{ color: MUTED_ICON_COLORS.success }}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 text-2xl font-bold tabular-nums text-white">
            {(summary?.goalConversionRate ?? 0).toFixed(1)}%
          </p>
          <p className="mt-1 text-[11px] text-slate-400">
            {summary?.goalConversionSessions ?? 0} of {totalSessions} sessions
          </p>
        </div>
      </section>

      {/* Special Event Charts */}
      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
        <ChartCard
          title={`Special Event Triggers Over Time (${range})`}
          subtitle="Time-series activity of custom & goal events"
          icon={<Activity className="h-4 w-4" aria-hidden="true" />}
          iconColor="#a855f7"
        >
          <div className="h-60 w-full">
            {summary && summary.timeseries.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={summary.timeseries}
                  margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="customGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#a855f7" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148, 163, 184, 0.1)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="bucket"
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={{ stroke: "rgba(148, 163, 184, 0.16)" }}
                    minTickGap={24}
                    interval="preserveStartEnd"
                  />
                  <YAxis
                    stroke="#64748b"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    domain={[0, "auto"]}
                  />
                  <Tooltip content={<ChartTooltipContent />} />
                  <Area
                    type="monotone"
                    dataKey="customEvents"
                    name="Special Events"
                    stroke="#a855f7"
                    fill="url(#customGrad)"
                    strokeWidth={2}
                    dot={false}
                    baseValue={0}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                {loadingSummary
                  ? "Loading chart..."
                  : "No special event activity recorded in this range yet."}
              </div>
            )}
          </div>
        </ChartCard>

        <ChartCard
          title="Triggers vs Unique Visitors"
          subtitle="Comparison across configured special events"
          icon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          iconColor="#6366f1"
        >
          {eventComparisonBars.length === 0 ? (
            <div className="flex h-60 items-center justify-center text-xs text-slate-500">
              Configure special events to compare engagement.
            </div>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={eventComparisonBars}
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
                    dataKey="name"
                    width={125}
                    stroke="#94a3b8"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val: string) =>
                      val.length > 16 ? `${val.slice(0, 15)}…` : val
                    }
                  />
                  <Tooltip
                    cursor={{ fill: "rgba(148, 163, 184, 0.06)" }}
                    content={<ChartTooltipContent />}
                  />
                  <Bar
                    dataKey="triggers"
                    name="Triggers"
                    fill="#a855f7"
                    radius={[0, 4, 4, 0]}
                    barSize={10}
                  />
                  <Bar
                    dataKey="visitors"
                    name="Visitors"
                    fill="#22d3ee"
                    radius={[0, 4, 4, 0]}
                    barSize={10}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>
      </div>

      {/* Configured Special Events Table */}
      <section className="pulse-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="configured-events-heading"
              className="text-sm font-semibold text-zinc-200"
            >
              Configured Special Events
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              Project-scoped event registry with custom Iconify icons and live performance.
            </p>
          </div>
        </div>

        {loadingDefs ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            Loading configured events...
          </p>
        ) : specialEvents.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-8 text-center">
            <Sparkles
              className="mx-auto mb-3 h-8 w-8"
              style={{ color: MUTED_ICON_COLORS.indigo }}
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-white">
              No special events configured yet
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-zinc-400">
              Define your first special event (for example,{" "}
              <code className="text-indigo-300">image_scanning</code> with a scan icon for{" "}
              {currentApp?.name ?? "your app"}) so you can track it clearly across every report.
            </p>
            <button
              type="button"
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Special Event
            </button>
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="configured-events-heading"
            className="special-events-table-wrapper overflow-x-auto"
          >
            <table className="special-events-table w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Event
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Category
                  </th>
                  <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                    Triggers
                  </th>
                  <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                    Visitors
                  </th>
                  <th scope="col" className="py-2.5 pr-4 text-right font-medium">
                    Session Rate
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Properties / Top Path
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Last Seen
                  </th>
                  <th scope="col" className="py-2.5 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {paginatedSpecialEvents.map((ev) => {
                  const stats = statsByEventName.get(ev.event_key);
                  const count = stats?.count ?? 0;
                  const uniqueVisitors = stats?.uniqueVisitors ?? 0;
                  const sessionRate =
                    totalSessions > 0 && stats
                      ? ((stats.sessions / totalSessions) * 100).toFixed(1)
                      : "0.0";
                  const propList = Array.from(
                    new Set([
                      ...(ev.expected_props ?? []),
                      ...(stats?.propKeys ?? []),
                    ]),
                  );
                  const isConfirmingDelete = confirmDeleteId === ev.id;

                  return (
                    <tr key={ev.id} className="hover:bg-zinc-800/30">
                      <th scope="row" className="py-3 pr-4 font-normal">
                        <div>
                          <SpecialEventBadge
                            definition={ev}
                            eventName={ev.event_key}
                          />
                          {ev.description && (
                            <p className="mt-1 max-w-xs truncate pl-11 text-[11px] text-zinc-500">
                              {ev.description}
                            </p>
                          )}
                        </div>
                      </th>
                      <td data-label="Category" className="py-3 pr-4">
                        <span className="inline-flex whitespace-nowrap rounded-md border border-zinc-800 bg-zinc-900/90 px-2 py-0.5 text-[11px] font-medium text-zinc-300">
                          {categoryLabelMap.get(ev.category) ?? ev.category}
                        </span>
                      </td>
                      <td
                        data-label="Triggers"
                        className="py-3 pr-4 text-right font-semibold tabular-nums text-white"
                      >
                        {count.toLocaleString()}
                      </td>
                      <td
                        data-label="Visitors"
                        className="py-3 pr-4 text-right tabular-nums text-zinc-300"
                      >
                        {uniqueVisitors.toLocaleString()}
                      </td>
                      <td
                        data-label="Session Rate"
                        className="py-3 pr-4 text-right tabular-nums text-zinc-300"
                      >
                        {sessionRate}%
                      </td>
                      <td data-label="Properties" className="max-w-xs py-3 pr-4">
                        <div className="flex flex-wrap gap-1">
                          {propList.slice(0, 4).map((p) => (
                            <code
                              key={p}
                              className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-indigo-300"
                            >
                              {p}
                            </code>
                          ))}
                          {propList.length === 0 && (
                            <span className="text-zinc-500">—</span>
                          )}
                        </div>
                        {stats?.topPaths?.[0] && (
                          <span className="mt-1 block truncate font-mono text-[10px] text-zinc-500">
                            Top: {stats.topPaths[0].path}
                          </span>
                        )}
                      </td>
                      <td
                        data-label="Last Seen"
                        className="whitespace-nowrap py-3 pr-4 text-zinc-400"
                      >
                        {stats?.lastSeen
                          ? new Date(stats.lastSeen).toLocaleString()
                          : "No events yet"}
                      </td>
                      <td data-label="Actions" className="py-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setSnippetEvent(ev)}
                            aria-label={`View SDK snippet for ${ev.name}`}
                            title="View SDK snippet & test event"
                            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-indigo-300"
                          >
                            <Code2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => filterLiveStreamByEvent(ev.event_key)}
                            aria-label={`View ${ev.name} in Live Stream`}
                            title="Filter Live Stream by this event"
                            className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-emerald-300"
                          >
                            <Filter className="h-4 w-4" aria-hidden="true" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(ev)}
                                aria-label={`Edit ${ev.name}`}
                                title="Edit event configuration"
                                className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              {isConfirmingDelete ? (
                                <div className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-1.5 py-0.5">
                                  <button
                                    type="button"
                                    disabled={deleting}
                                    onClick={() => void handleConfirmDelete(ev.id)}
                                    className="text-[11px] font-semibold text-rose-300 hover:text-rose-200"
                                  >
                                    Confirm
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(null)}
                                    className="text-[11px] text-zinc-400 hover:text-zinc-200"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(ev.id)}
                                  aria-label={`Delete ${ev.name}`}
                                  title="Delete event configuration"
                                  className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-400"
                                >
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {specialEvents.length > 0 && (
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            itemLabel="configured events"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </section>

      {/* Auto-Discovered Unconfigured Custom Events */}
      {unconfiguredEvents.length > 0 && (
        <section className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-amber-200">
                Unconfigured Custom Events Detected
              </h2>
              <p className="mt-0.5 text-xs text-zinc-400">
                These custom event IDs arrived from your SDK but don&apos;t have a display name or Iconify icon configured yet.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {unconfiguredEvents.map((item) => (
              <div
                key={item.eventName}
                className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate font-mono text-xs font-semibold text-amber-300">
                      {item.eventName}
                    </code>
                    <span className="shrink-0 rounded-full bg-zinc-800 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-zinc-200">
                      {item.count.toLocaleString()}×
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-zinc-400">
                    {item.uniqueVisitors} visitor(s) • Last seen{" "}
                    {new Date(item.lastSeen).toLocaleDateString()}
                  </p>
                  {item.propKeys.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {item.propKeys.slice(0, 4).map((pk) => (
                        <code
                          key={pk}
                          className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300"
                        >
                          {pk}
                        </code>
                      ))}
                    </div>
                  )}
                </div>
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => openPrefillModal(item)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/25"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Configure &amp; Pick Icon
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Create / Edit Modal */}
      <SpecialEventModal
        open={modalOpen}
        appId={selectedAppId}
        appName={currentApp?.name}
        editingEvent={editingEvent}
        prefill={prefill}
        onClose={() => {
          setModalOpen(false);
          setEditingEvent(null);
          setPrefill(null);
        }}
      />

      {/* SDK Snippet & Quick Test Modal */}
      <SpecialEventSnippetModal
        event={snippetEvent}
        appSlug={currentApp?.slug ?? ""}
        onClose={() => setSnippetEvent(null)}
      />
    </div>
  );
}
