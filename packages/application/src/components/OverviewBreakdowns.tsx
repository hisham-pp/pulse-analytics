"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { Check, Copy, Filter, Maximize2, Search } from "lucide-react";
import type { BreakdownItem, UtmAttributionItem } from "@/lib/types";
import type { FilterState } from "@/components/GlobalFilters";
import {
  BrowserIcon,
  CountryFlag,
  DeviceIcon,
  OsIcon,
  SiteFavicon,
  formatCountryName,
} from "@/components/AnalyticsIcons";
import { CoreIconify } from "@/components/core/CoreIconify";
import { resolveWebsiteIcon } from "@/components/core/iconMappings";

const MAX_CARD_ITEMS = 6;

export type BreakdownKind =
  | "default"
  | "country"
  | "browser"
  | "os"
  | "device";

export interface NormalizedBreakdownRow {
  key: string;
  label: string;
  displayLabel: string;
  filterValue: string;
  filterKey?: keyof FilterState;
  visitors: number;
  events: number;
  sublabel?: string;
  icon?: ReactNode;
}

export type FilterToggleHandler = (
  key: keyof FilterState,
  value: string,
) => void;

function getBreakdownFilterKey(kind: BreakdownKind): keyof FilterState {
  switch (kind) {
    case "country":
      return "country";
    case "browser":
      return "browser";
    case "os":
      return "os";
    case "device":
      return "device";
    default:
      return "path";
  }
}

function renderBreakdownIcon(label: string, kind: BreakdownKind): ReactNode {
  switch (kind) {
    case "country":
      return <CountryFlag country={label} showName={false} />;
    case "browser":
      return <BrowserIcon browser={label} />;
    case "os":
      return <OsIcon os={label} />;
    case "device":
      return <DeviceIcon device={label} />;
    default:
      return null;
  }
}

function RowActions({
  row,
  isFiltered,
  copiedKey,
  onCopy,
  onToggleFilter,
}: {
  row: NormalizedBreakdownRow;
  isFiltered: boolean;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onToggleFilter?: FilterToggleHandler;
}) {
  const isCopied = copiedKey === row.key;

  return (
    <div
      className={`flex shrink-0 items-center gap-1 transition-opacity duration-150 ${
        isFiltered
          ? "opacity-100"
          : "opacity-0 group-hover/row:opacity-100 group-focus-within/row:opacity-100 [@media(hover:none)]:opacity-100"
      }`}
    >
      <button
        type="button"
        onClick={() => onCopy(row.key, row.filterValue)}
        aria-label={`Copy ${row.displayLabel}`}
        title={isCopied ? "Copied" : `Copy ${row.displayLabel}`}
        className="rounded p-1 text-zinc-400 transition hover:bg-zinc-700/70 hover:text-zinc-100"
      >
        {isCopied ? (
          <Check className="h-3 w-3 text-emerald-400" />
        ) : (
          <Copy className="h-3 w-3" />
        )}
      </button>
      {row.filterKey && onToggleFilter && (
        <button
          type="button"
          onClick={() => onToggleFilter(row.filterKey!, row.filterValue)}
          aria-label={
            isFiltered
              ? `Remove filter for ${row.displayLabel}`
              : `Filter by ${row.displayLabel}`
          }
          aria-pressed={isFiltered}
          title={
            isFiltered
              ? `Remove filter: ${row.displayLabel}`
              : `Filter by ${row.displayLabel}`
          }
          className={`rounded p-1 transition ${
            isFiltered
              ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40 hover:bg-indigo-500/30"
              : "text-zinc-400 hover:bg-zinc-700/70 hover:text-zinc-100"
          }`}
        >
          <Filter className="h-3 w-3" />
        </button>
      )}
    </div>
  );
}

function CardExpandPill({
  title,
  totalCount,
  onOpen,
}: {
  title: string;
  totalCount: number;
  onOpen: () => void;
}) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex justify-center">
      <button
        type="button"
        onClick={onOpen}
        aria-label={`View all ${title} (${totalCount})`}
        title={`View All ${title}`}
        className="pointer-events-auto group/pill inline-flex h-5 min-w-10 items-center justify-center gap-1.5 rounded-full border border-zinc-700/80 bg-zinc-900/95 px-2 text-[11px] font-medium text-zinc-300 shadow-lg backdrop-blur transition-all duration-200 hover:border-zinc-500 hover:bg-zinc-800 hover:text-white group-hover/card:h-7 group-hover/card:px-3 group-focus-within/card:h-7 group-focus-within/card:px-3 [@media(hover:none)]:h-7 [@media(hover:none)]:px-3"
      >
        <span className="h-1 w-4 rounded-full bg-zinc-500 transition-all duration-200 group-hover/card:hidden group-focus-within/card:hidden [@media(hover:none)]:hidden" />
        <span className="hidden items-center gap-1.5 group-hover/card:inline-flex group-focus-within/card:inline-flex [@media(hover:none)]:inline-flex">
          <Maximize2 className="h-3 w-3 shrink-0" />
          <span>View All</span>
          {totalCount > MAX_CARD_ITEMS && (
            <span className="text-zinc-400">({totalCount})</span>
          )}
        </span>
      </button>
    </div>
  );
}

function BreakdownExpandedDialog({
  open,
  title,
  rows,
  secondaryMetricLabel,
  filters,
  onToggleFilter,
  onClose,
}: {
  open: boolean;
  title: string;
  rows: NormalizedBreakdownRow[];
  secondaryMetricLabel: string;
  filters?: FilterState;
  onToggleFilter?: FilterToggleHandler;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();
  const [search, setSearch] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const showSearch = rows.length > MAX_CARD_ITEMS;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      setSearch("");
      dialog.showModal();
      if (showSearch) {
        requestAnimationFrame(() => {
          searchInputRef.current?.focus();
        });
      }
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open, showSearch]);

  // Fallback for browsers without native <dialog closedby="any"> support (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect();
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      );
    };

    const handlePointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event);
    };
    const handlePointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", handlePointerDown);
    dialog.addEventListener("pointerup", handlePointerUp);
    return () => {
      dialog.removeEventListener("pointerdown", handlePointerDown);
      dialog.removeEventListener("pointerup", handlePointerUp);
    };
  }, []);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) =>
        row.displayLabel.toLowerCase().includes(q) ||
        row.label.toLowerCase().includes(q) ||
        (row.sublabel?.toLowerCase().includes(q) ?? false),
    );
  }, [rows, search]);

  const maxVisitors = rows.reduce((acc, row) => Math.max(acc, row.visitors), 1);
  const totalVisitors = rows.reduce((acc, row) => acc + row.visitors, 0);

  function handleCopy(key: string, text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1500);
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      {...({ closedby: "any" } as Record<string, unknown>)}
      className="breakdown-modal m-auto h-[min(800px,80vh)] w-[min(600px,calc(100vw-2rem))] overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 p-0 text-zinc-100 shadow-2xl"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between border-b border-zinc-800/80 px-5 py-4">
        <h1 id={titleId} className="text-base font-semibold text-white">
          {title}
        </h1>
        <div className="flex items-center gap-6 text-[11px] font-medium uppercase tracking-wider text-zinc-500">
          <span className="w-24 text-right">Visitors</span>
          <span className="w-16 text-right">{secondaryMetricLabel}</span>
        </div>
      </div>

      {/* Search Input */}
      {showSearch && (
        <div className="border-b border-zinc-800/80 px-5 py-3">
          <div className="relative flex items-center">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-zinc-500" />
            <input
              ref={searchInputRef}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${title.toLowerCase()}...`}
              aria-label={`Search ${title}`}
              className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-12 text-sm text-zinc-100 placeholder-zinc-500 outline-none transition focus:border-indigo-500"
            />
            <kbd className="pointer-events-none absolute right-2.5 rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[10px] text-zinc-400">
              Esc
            </kbd>
          </div>
        </div>
      )}

      {/* Scrollable List */}
      <div className="flex-1 overflow-y-auto px-5 py-3">
        {filteredRows.length === 0 ? (
          <p className="py-12 text-center text-xs text-zinc-500">
            No matching {title.toLowerCase()} found.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {filteredRows.map((row) => {
              const barPct = Math.max(
                4,
                Math.round((row.visitors / maxVisitors) * 100),
              );
              const sharePct =
                totalVisitors > 0
                  ? Math.round((row.visitors / totalVisitors) * 100)
                  : 0;
              const isFiltered = Boolean(
                row.filterKey && filters?.[row.filterKey] === row.filterValue,
              );

              return (
                <li
                  key={row.key}
                  className={`group/row relative overflow-hidden rounded-lg ${
                    isFiltered ? "ring-1 ring-indigo-500/40" : ""
                  }`}
                >
                  <div
                    className={`absolute inset-y-0 left-0 rounded-lg ${
                      isFiltered ? "bg-indigo-500/20" : "bg-zinc-800/75"
                    }`}
                    style={{ width: `${barPct}%` }}
                  />
                  <div className="relative flex items-center justify-between gap-3 px-3 py-2 text-xs">
                    <span className="flex min-w-0 flex-1 items-center gap-2.5 font-medium text-zinc-200">
                      {row.icon}
                      <span className="truncate">{row.displayLabel}</span>
                      {row.sublabel && (
                        <span className="truncate text-zinc-500">
                          / {row.sublabel}
                        </span>
                      )}
                    </span>

                    <div className="flex shrink-0 items-center gap-3">
                      <RowActions
                        row={row}
                        isFiltered={isFiltered}
                        copiedKey={copiedKey}
                        onCopy={handleCopy}
                        onToggleFilter={onToggleFilter}
                      />
                      <div className="flex items-center gap-6 tabular-nums">
                        <span className="flex w-24 items-center justify-end gap-2">
                          <span className="text-zinc-400">
                            {row.visitors > 0 && sharePct === 0
                              ? "<1%"
                              : `${sharePct}%`}
                          </span>
                          <span className="h-3 w-px bg-zinc-700/80" />
                          <strong className="font-semibold text-zinc-100">
                            {row.visitors.toLocaleString()}
                          </strong>
                        </span>
                        <span className="w-16 text-right text-zinc-400">
                          {row.events.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Footer Close Button */}
      <form method="dialog" className="border-t border-zinc-800 bg-zinc-950 p-3">
        <button
          type="submit"
          className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-800 hover:text-white"
        >
          Close
        </button>
      </form>
    </dialog>
  );
}

export function BreakdownCard({
  title,
  items,
  emptyLabel = "No data yet",
  kind = "default",
  filters,
  onToggleFilter,
}: {
  title: string;
  items: BreakdownItem[];
  emptyLabel?: string;
  kind?: BreakdownKind;
  filters?: FilterState;
  onToggleFilter?: FilterToggleHandler;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const filterKey = getBreakdownFilterKey(kind);

  const rows = useMemo<NormalizedBreakdownRow[]>(() => {
    return [...items]
      .sort((a, b) => {
        if (b.count !== a.count) return b.count - a.count;
        return b.uniqueVisitors - a.uniqueVisitors;
      })
      .map((item) => ({
        key: item.label,
        label: item.label,
        displayLabel:
          kind === "country" ? formatCountryName(item.label) : item.label,
        filterValue: item.label,
        filterKey,
        visitors: item.uniqueVisitors,
        events: item.count,
        icon: renderBreakdownIcon(item.label, kind),
      }));
  }, [items, kind, filterKey]);

  const visibleRows = rows.slice(0, MAX_CARD_ITEMS);
  const hasOverflow = rows.length > MAX_CARD_ITEMS;
  const maxEvents = rows.reduce((acc, row) => Math.max(acc, row.events), 1);

  function handleCopy(key: string, text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1500);
  }

  return (
    <>
      <section className="group/card relative flex h-full min-h-[340px] flex-col rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 pb-10">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-zinc-200">{title}</h3>
          <span className="text-xs text-zinc-500">Events / Visitors</span>
        </div>

        {visibleRows.length === 0 ? (
          <p className="flex flex-1 items-center justify-center text-center text-xs text-zinc-500">
            {emptyLabel}
          </p>
        ) : (
          <div className="relative flex-1">
            <ul className="space-y-2">
              {visibleRows.map((row) => {
                const pct = Math.max(
                  4,
                  Math.round((row.events / maxEvents) * 100),
                );
                const isFiltered = Boolean(
                  row.filterKey && filters?.[row.filterKey] === row.filterValue,
                );

                return (
                  <li
                    key={row.key}
                    className={`group/row relative overflow-hidden rounded-lg ${
                      isFiltered ? "ring-1 ring-indigo-500/40" : ""
                    }`}
                  >
                    <div
                      className={`absolute inset-y-0 left-0 rounded-lg ${
                        isFiltered ? "bg-indigo-500/20" : "bg-indigo-500/12"
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                    <div className="relative flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
                      <span className="flex min-w-0 items-center gap-2 pr-2 font-medium text-zinc-200">
                        {row.icon}
                        <span className="truncate">{row.displayLabel}</span>
                      </span>
                      <div className="flex shrink-0 items-center gap-2">
                        <RowActions
                          row={row}
                          isFiltered={isFiltered}
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                          onToggleFilter={onToggleFilter}
                        />
                        <span className="tabular-nums text-zinc-400">
                          <strong className="font-semibold text-zinc-100">
                            {row.events.toLocaleString()}
                          </strong>{" "}
                          <span className="text-zinc-500">({row.visitors})</span>
                        </span>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            {hasOverflow && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-900 via-zinc-900/75 to-transparent"
              />
            )}
          </div>
        )}

        {rows.length > 0 && (
          <CardExpandPill
            title={title}
            totalCount={rows.length}
            onOpen={() => setExpanded(true)}
          />
        )}
      </section>

      <BreakdownExpandedDialog
        open={expanded}
        title={title}
        rows={rows}
        secondaryMetricLabel="Events"
        filters={filters}
        onToggleFilter={onToggleFilter}
        onClose={() => setExpanded(false)}
      />
    </>
  );
}

type ReferrerTabId = "referrers" | "utm";

export function ReferrersCard({
  referrers,
  utmAttribution,
  filters,
  onToggleFilter,
}: {
  referrers: BreakdownItem[];
  utmAttribution: UtmAttributionItem[];
  filters?: FilterState;
  onToggleFilter?: FilterToggleHandler;
}) {
  const [activeTab, setActiveTab] = useState<ReferrerTabId>("referrers");
  const [expanded, setExpanded] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const baseId = useId();
  const refTabRef = useRef<HTMLButtonElement | null>(null);
  const utmTabRef = useRef<HTMLButtonElement | null>(null);

  const referrerRows = useMemo<NormalizedBreakdownRow[]>(() => {
    return [...referrers]
      .sort((a, b) => {
        const aDirect = a.label === "Direct / None" ? 1 : 0;
        const bDirect = b.label === "Direct / None" ? 1 : 0;
        if (aDirect !== bDirect) return aDirect - bDirect;
        if (b.uniqueVisitors !== a.uniqueVisitors) {
          return b.uniqueVisitors - a.uniqueVisitors;
        }
        return b.count - a.count;
      })
      .map((item) => ({
        key: item.label,
        label: item.label,
        displayLabel: item.label,
        filterValue: item.label,
        filterKey: "referrer" as const,
        visitors: item.uniqueVisitors,
        events: item.count,
        icon: <SiteFavicon domain={item.label} />,
      }));
  }, [referrers]);

  const utmRows = useMemo<NormalizedBreakdownRow[]>(() => {
    return utmAttribution
      .filter(
        (item) =>
          !(
            item.source === "(direct)" &&
            item.medium === "(none)" &&
            item.campaign === "(none)"
          ),
      )
      .map((item) => {
        const subParts = [
          item.medium !== "(none)" ? item.medium : null,
          item.campaign !== "(none)" ? item.campaign : null,
        ].filter(Boolean);
        const mappedSource = resolveWebsiteIcon(item.source);

        return {
          key: `${item.source}|${item.medium}|${item.campaign}`,
          label: item.source,
          displayLabel: item.source,
          filterValue: item.source,
          filterKey:
            item.source !== "(direct)" ? ("utmSource" as const) : undefined,
          visitors: item.visitors,
          events: item.sessions,
          sublabel: subParts.length > 0 ? subParts.join(" / ") : undefined,
          icon: (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-zinc-800/80">
              {mappedSource ? (
                <CoreIconify
                  icon={mappedSource.icon}
                  color={mappedSource.color}
                  size={14}
                />
              ) : (
                <CoreIconify icon="lucide:tag" color="#818cf8" size={14} />
              )}
            </span>
          ),
        };
      });
  }, [utmAttribution]);

  const visibleReferrers = referrerRows.slice(0, MAX_CARD_ITEMS);
  const visibleUtm = utmRows.slice(0, MAX_CARD_ITEMS);

  const maxReferrerVisitors = referrerRows.reduce(
    (acc, item) => Math.max(acc, item.visitors),
    1,
  );
  const maxUtmVisitors = utmRows.reduce(
    (acc, item) => Math.max(acc, item.visitors),
    1,
  );

  function handleCopy(key: string, text: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === key ? null : curr));
    }, 1500);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowRight" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    event.preventDefault();
    const nextTab: ReferrerTabId =
      event.key === "Home"
        ? "referrers"
        : event.key === "End"
          ? "utm"
          : activeTab === "referrers"
            ? "utm"
            : "referrers";

    setActiveTab(nextTab);
    if (nextTab === "referrers") {
      refTabRef.current?.focus();
    } else {
      utmTabRef.current?.focus();
    }
  }

  const refTabId = `${baseId}-referrers-tab`;
  const utmTabId = `${baseId}-utm-tab`;
  const activeRows = activeTab === "referrers" ? referrerRows : utmRows;
  const activeTitle =
    activeTab === "referrers" ? "Referrers" : "UTM Parameters";

  return (
    <>
      <section className="group/card relative flex h-full min-h-[340px] flex-col rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 pb-10">
        <div className="mb-4 flex items-center justify-between border-b border-zinc-800/80">
          <div
            role="tablist"
            aria-label="Referrer and UTM views"
            className="flex items-center gap-4"
          >
            <button
              ref={refTabRef}
              id={refTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === "referrers"}
              tabIndex={activeTab === "referrers" ? 0 : -1}
              onClick={() => setActiveTab("referrers")}
              onKeyDown={handleTabKeyDown}
              className={`relative pb-2.5 text-sm font-medium transition ${
                activeTab === "referrers"
                  ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-indigo-400"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Referrers
            </button>
            <button
              ref={utmTabRef}
              id={utmTabId}
              type="button"
              role="tab"
              aria-selected={activeTab === "utm"}
              tabIndex={activeTab === "utm" ? 0 : -1}
              onClick={() => setActiveTab("utm")}
              onKeyDown={handleTabKeyDown}
              className={`relative pb-2.5 text-sm font-medium transition ${
                activeTab === "utm"
                  ? "text-white after:absolute after:inset-x-0 after:bottom-0 after:border-b-2 after:border-indigo-400"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              UTM Parameters
            </button>
          </div>
          <span className="pb-2.5 text-xs uppercase tracking-wider text-zinc-500">
            Visitors
          </span>
        </div>

        <div
          role="tabpanel"
          aria-labelledby={refTabId}
          hidden={activeTab !== "referrers"}
          className={activeTab === "referrers" ? "flex flex-1 flex-col" : undefined}
        >
          {visibleReferrers.length === 0 ? (
            <p className="flex flex-1 items-center justify-center text-center text-xs text-zinc-500">
              No referrers recorded yet.
            </p>
          ) : (
            <div className="relative flex-1">
              <ul className="space-y-2">
                {visibleReferrers.map((row) => {
                  const pct = Math.max(
                    4,
                    Math.round((row.visitors / maxReferrerVisitors) * 100),
                  );
                  const isFiltered = Boolean(
                    row.filterKey && filters?.[row.filterKey] === row.filterValue,
                  );

                  return (
                    <li
                      key={row.key}
                      className={`group/row relative overflow-hidden rounded-lg ${
                        isFiltered ? "ring-1 ring-indigo-500/40" : ""
                      }`}
                      title={`${row.label} • ${row.visitors.toLocaleString()} visitors (${row.events.toLocaleString()} pageviews)`}
                    >
                      <div
                        className={`absolute inset-y-0 left-0 rounded-lg ${
                          isFiltered ? "bg-indigo-500/20" : "bg-zinc-800/70"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
                        <span className="flex min-w-0 items-center gap-2.5 pr-2 font-medium text-zinc-200">
                          {row.icon}
                          <span className="truncate">{row.displayLabel}</span>
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <RowActions
                            row={row}
                            isFiltered={isFiltered}
                            copiedKey={copiedKey}
                            onCopy={handleCopy}
                            onToggleFilter={onToggleFilter}
                          />
                          <span className="font-semibold tabular-nums text-zinc-100">
                            {row.visitors.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {referrerRows.length > MAX_CARD_ITEMS && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-900 via-zinc-900/75 to-transparent"
                />
              )}
            </div>
          )}
        </div>

        <div
          role="tabpanel"
          aria-labelledby={utmTabId}
          hidden={activeTab !== "utm"}
          className={activeTab === "utm" ? "flex flex-1 flex-col" : undefined}
        >
          {visibleUtm.length === 0 ? (
            <p className="flex flex-1 items-center justify-center text-center text-xs text-zinc-500">
              No UTM parameters recorded yet.
            </p>
          ) : (
            <div className="relative flex-1">
              <ul className="space-y-2">
                {visibleUtm.map((row) => {
                  const pct = Math.max(
                    4,
                    Math.round((row.visitors / maxUtmVisitors) * 100),
                  );
                  const isFiltered = Boolean(
                    row.filterKey && filters?.[row.filterKey] === row.filterValue,
                  );

                  return (
                    <li
                      key={row.key}
                      className={`group/row relative overflow-hidden rounded-lg ${
                        isFiltered ? "ring-1 ring-indigo-500/40" : ""
                      }`}
                    >
                      <div
                        className={`absolute inset-y-0 left-0 rounded-lg ${
                          isFiltered ? "bg-indigo-500/25" : "bg-indigo-500/15"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                      <div className="relative flex items-center justify-between gap-2 px-3 py-1.5 text-xs">
                        <span className="flex min-w-0 items-center gap-2 pr-2">
                          {row.icon}
                          <span className="truncate font-medium text-zinc-200">
                            {row.displayLabel}
                          </span>
                          {row.sublabel && (
                            <span className="truncate text-zinc-500">
                              / {row.sublabel}
                            </span>
                          )}
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          <RowActions
                            row={row}
                            isFiltered={isFiltered}
                            copiedKey={copiedKey}
                            onCopy={handleCopy}
                            onToggleFilter={onToggleFilter}
                          />
                          <span className="font-semibold tabular-nums text-zinc-100">
                            {row.visitors.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
              {utmRows.length > MAX_CARD_ITEMS && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-zinc-900 via-zinc-900/75 to-transparent"
                />
              )}
            </div>
          )}
        </div>

        {activeRows.length > 0 && (
          <CardExpandPill
            title={activeTitle}
            totalCount={activeRows.length}
            onOpen={() => setExpanded(true)}
          />
        )}
      </section>

      <BreakdownExpandedDialog
        open={expanded}
        title={activeTitle}
        rows={activeRows}
        secondaryMetricLabel={
          activeTab === "referrers" ? "Page Views" : "Sessions"
        }
        filters={filters}
        onToggleFilter={onToggleFilter}
        onClose={() => setExpanded(false)}
      />
    </>
  );
}
