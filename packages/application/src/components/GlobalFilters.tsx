"use client";

import { Filter, X, Download } from "lucide-react";
import { useState } from "react";
import { CoreAutocomplete } from "./core/CoreAutocomplete";
import type { TimeRange } from "@/lib/types";
import {
  type FilterOptions,
  useGetAnalyticsFiltersQuery,
} from "@/store/services/analyticsApi";

export interface FilterState {
  country: string | null;
  browser: string | null;
  device: string | null;
  utmSource: string | null;
  path: string | null;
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
  devices: [],
  utmSources: [],
  paths: [],
};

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

  const activeFilterCount = Object.values(filters).filter(Boolean).length;

  function clearFilters() {
    onFiltersChange({
      country: null,
      browser: null,
      device: null,
      utmSource: null,
      path: null,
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
        <div className="flex items-center gap-3">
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
        <div className="mt-4 grid gap-4 border-t border-zinc-800 pt-4 sm:grid-cols-2 lg:grid-cols-3">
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
        </div>
      )}
    </div>
  );
}
