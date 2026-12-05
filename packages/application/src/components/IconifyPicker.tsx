"use client";

import { useEffect, useId, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { CoreIconify } from "@/components/core/CoreIconify";
import {
  CURATED_SPECIAL_ICONS,
  ICON_PREFIX_FILTERS,
  isValidIconifyId,
} from "@/lib/special-events";
import { useSearchIconsQuery } from "@/store/services/analyticsApi";

interface Props {
  value: string;
  color: string;
  onChange: (iconId: string) => void;
}

export function IconifyPicker({ value, color, onChange }: Props) {
  const searchInputId = useId();
  const customInputId = useId();
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [prefix, setPrefix] = useState("");
  const [customInput, setCustomInput] = useState(value);

  useEffect(() => {
    setCustomInput(value);
  }, [value]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 260);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const { data, isFetching } = useSearchIconsQuery({
    q: debouncedQuery,
    prefix: prefix || undefined,
    limit: 48,
  });

  const icons = data?.icons ?? [...CURATED_SPECIAL_ICONS];
  const statusText = isFetching
    ? "Searching Iconify icons..."
    : debouncedQuery
      ? `${icons.length} of ${data?.total ?? icons.length} icons for "${debouncedQuery}"${
          data?.source === "fallback" ? " (offline fallback)" : ""
        }`
      : `Showing ${icons.length} curated starter icons — search 200,000+ Iconify icons above`;

  function handleApplyCustom(raw: string) {
    setCustomInput(raw);
    const trimmed = raw.trim();
    if (isValidIconifyId(trimmed)) {
      onChange(trimmed);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1">
          <label
            htmlFor={searchInputId}
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Search Iconify Icons
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              id={searchInputId}
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search e.g. scan, camera, cart, rocket, sparkle..."
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-900 py-2 pl-9 pr-9 text-sm text-white outline-none focus:border-indigo-500"
            />
            {isFetching && (
              <Loader2
                className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-indigo-400"
                aria-hidden="true"
              />
            )}
          </div>
        </div>

        <div className="sm:w-52">
          <label
            htmlFor={customInputId}
            className="mb-1 block text-xs font-medium text-zinc-300"
          >
            Selected Iconify ID
          </label>
          <input
            id={customInputId}
            type="text"
            value={customInput}
            onChange={(e) => handleApplyCustom(e.target.value)}
            placeholder="lucide:scan-line"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            className="min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 font-mono text-xs text-zinc-100 outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Icon set prefix filter */}
      <div
        role="group"
        aria-label="Filter icon set"
        className="flex flex-wrap gap-1.5"
      >
        {ICON_PREFIX_FILTERS.map((opt) => {
          const active = prefix === opt.value;
          return (
            <button
              key={opt.value || "all"}
              type="button"
              aria-pressed={active}
              onClick={() => setPrefix(opt.value)}
              className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? "bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-500/40"
                  : "bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* Polite status announcement */}
      <p className="text-[11px] text-zinc-400" aria-live="polite">
        {statusText}
      </p>

      {/* Icon results grid */}
      <div className="max-h-52 overflow-y-auto pr-1">
        {icons.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-800 py-6 text-center text-xs text-zinc-500">
            No icons found for &ldquo;{debouncedQuery}&rdquo;. Try another keyword or switch to &ldquo;All Icon Sets&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-8">
            {icons.map((iconId) => {
              const selected = value === iconId;
              return (
                <button
                  key={iconId}
                  type="button"
                  onClick={() => {
                    onChange(iconId);
                    setCustomInput(iconId);
                  }}
                  aria-label={`Select icon ${iconId}`}
                  aria-pressed={selected}
                  title={iconId}
                  className={`flex min-h-11 items-center justify-center rounded-lg border p-2 transition focus-visible:outline-2 focus-visible:outline-indigo-400 ${
                    selected
                      ? "border-indigo-400 bg-indigo-500/20 ring-1 ring-indigo-400/50"
                      : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700 hover:bg-zinc-800"
                  }`}
                >
                  <CoreIconify
                    icon={iconId}
                    size={20}
                    color={selected ? color : "#e4e4e7"}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
