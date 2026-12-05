"use client";

import { Filter, X, Download } from "lucide-react";
import { useState, useEffect } from "react";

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
  onExport: (format: "csv" | "json") => void;
}

interface FilterOptions {
  countries: string[];
  browsers: string[];
  devices: string[];
  utmSources: string[];
  paths: string[];
}

export function GlobalFilters({
  appId,
  range,
  filters,
  onFiltersChange,
  onExport,
}: Props) {
  const [options, setOptions] = useState<FilterOptions>({
    countries: [],
    browsers: [],
    devices: [],
    utmSources: [],
    paths: [],
  });
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    // Fetch unique filter values
    async function fetchOptions() {
      try {
        const res = await fetch(
          `/api/analytics/filters?appId=${encodeURIComponent(appId)}&range=${range}`
        );
        if (res.ok) {
          const data = await res.json();
          setOptions(data);
        }
      } catch (error) {
        console.error("Failed to fetch filter options:", error);
      }
    }
    void fetchOptions();
  }, [appId, range]);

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
        <div className="mt-4 grid gap-3 border-t border-zinc-800 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Country
            </label>
            <select
              value={filters.country ?? ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  country: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="">All countries</option>
              {options.countries.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Browser
            </label>
            <select
              value={filters.browser ?? ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  browser: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="">All browsers</option>
              {options.browsers.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Device Type
            </label>
            <select
              value={filters.device ?? ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  device: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="">All devices</option>
              {options.devices.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              UTM Source
            </label>
            <select
              value={filters.utmSource ?? ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  utmSource: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="">All sources</option>
              {options.utmSources.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-400">
              Page Path
            </label>
            <select
              value={filters.path ?? ""}
              onChange={(e) =>
                onFiltersChange({
                  ...filters,
                  path: e.target.value || null,
                })
              }
              className="w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
            >
              <option value="">All paths</option>
              {options.paths.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
