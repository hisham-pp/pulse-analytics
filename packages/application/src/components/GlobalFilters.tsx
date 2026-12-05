"use client";

import { Filter, X, Download } from "lucide-react";
import { useState } from "react";
import { CoreAutocomplete } from "./core/CoreAutocomplete";
import type { TimeRange } from "@/lib/types";
import {
  type FilterOptions,
  useGetAnalyticsFiltersQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

export interface FilterState {
  country: string | null;
  browser: string | null;
  os: string | null;
  device: string | null;
  utmSource: string | null;
  path: string | null;
  referrer: string | null;
  eventName?: string | null;
}

interface Props {
  appId: string;
  range: string;
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  onExport: (format: "csv" | "json") => Promise<void> | void;
}

const EMPTY_OPTIONS: FilterOptions = {
  countries: [],
  browsers: [],
  operatingSystems: [],
  devices: [],
  utmSources: [],
  paths: [],
  referrers: [],
};

const FILTER_LABELS: Array<{ key: keyof FilterState; label: string }> = [
  { key: "path", label: "Page" },
  { key: "country", label: "Country" },
  { key: "browser", label: "Browser" },
  { key: "os", label: "OS" },
  { key: "device", label: "Device" },
  { key: "referrer", label: "Referrer" },
  { key: "utmSource", label: "UTM" },
  { key: "eventName", label: "Event" },
];

export function GlobalFilters({
  appId,
  range,
  filters,
  onFiltersChange,
  onExport,
}: Props) {
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);

  const { data: options = EMPTY_OPTIONS } = useGetAnalyticsFiltersQuery(
    { appId, range: range as TimeRange },
    { skip: !appId },
  );
  const { data: specialEvents = [] } = useGetSpecialEventsQuery(appId, {
    skip: !appId,
  });

  const activeEntries = FILTER_LABELS.flatMap(({ key, label }) => {
    const value = filters[key];
    return value ? [{ key, label, value }] : [];
  });
  const activeFilterCount = activeEntries.length;

  function clearFilters() {
    onFiltersChange({
      country: null,
      browser: null,
      os: null,
      device: null,
      utmSource: null,
      path: null,
      referrer: null,
      eventName: null,
    });
  }

  async function handleExport(format: "csv" | "json") {
    setExporting(true);
    try {
      await onExport(format);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
              showFilters || activeFilterCount > 0
                ? "bg-indigo-500/15 text-indigo-300 ring-1 ring-indigo-500/30"
                : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
            }`}
          >
            <Filter className="h-4 w-4" />
            Filters
            {activeFilterCount > 0 && (
              <span className="rounded-full bg-indigo-500 px-1.5 py-0.5 text-xs font-semibold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeEntries.map(({ key, label, value }) => (
            <button
              key={key}
              type="button"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  [key]: null,
                })
              }
              title={`Remove ${label} filter`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-medium text-indigo-200 transition hover:bg-indigo-500/20"
            >
              <span className="text-indigo-400">{label}:</span>
              <span className="max-w-36 truncate">{value}</span>
              <X className="h-3 w-3 shrink-0 text-indigo-300" />
            </button>
          ))}

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 transition hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
              Clear all
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleExport("csv")}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => handleExport("json")}
            disabled={exporting}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-800 px-3 py-2 text-sm font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            JSON
          </button>
        </div>
      </div>

      {showFilters && (
        <div className="mt-4 grid gap-4 border-t border-zinc-800 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Country
            </label>
            <CoreAutocomplete
              value={filters.country}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  country: newValue,
                })
              }
              options={options.countries}
              placeholder="All countries"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Browser
            </label>
            <CoreAutocomplete
              value={filters.browser}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  browser: newValue,
                })
              }
              options={options.browsers}
              placeholder="All browsers"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Operating System
            </label>
            <CoreAutocomplete
              value={filters.os}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  os: newValue,
                })
              }
              options={options.operatingSystems}
              placeholder="All operating systems"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Device Type
            </label>
            <CoreAutocomplete
              value={filters.device}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  device: newValue,
                })
              }
              options={options.devices}
              placeholder="All devices"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Page Path
            </label>
            <CoreAutocomplete
              value={filters.path}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  path: newValue,
                })
              }
              options={options.paths}
              placeholder="All paths"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Referrer
            </label>
            <CoreAutocomplete
              value={filters.referrer}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  referrer: newValue,
                })
              }
              options={options.referrers}
              placeholder="All referrers"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              UTM Source
            </label>
            <CoreAutocomplete
              value={filters.utmSource}
              onChange={(_, newValue) =>
                onFiltersChange({
                  ...filters,
                  utmSource: newValue,
                })
              }
              options={options.utmSources}
              placeholder="All sources"
            />
          </div>

          {specialEvents.length > 0 && (
            <div>
              <label className="mb-1.5 block text-xs font-medium text-zinc-400">
                Special Event
              </label>
              <CoreAutocomplete
                value={
                  specialEvents.find(
                    (ev) => ev.event_key === (filters.eventName ?? null),
                  ) || null
                }
                onChange={(_, newValue) =>
                  onFiltersChange({
                    ...filters,
                    eventName: newValue ? newValue.event_key : null,
                  })
                }
                options={specialEvents}
                getOptionLabel={(opt) =>
                  typeof opt === "string"
                    ? opt
                    : `${opt.name} (${opt.event_key})`
                }
                isOptionEqualToValue={(a, b) => a.event_key === b.event_key}
                placeholder="All events"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
