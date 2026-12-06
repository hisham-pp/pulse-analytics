"use client";

import { useEffect, useId, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import {
  CoreChip,
  CoreIconify,
  CoreSpinner,
  CoreText,
  CoreTextField,
} from "@/components/core";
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
    <Paper variant="outlined" sx={{ p: 2, bgcolor: "background.default" }}>
      <Stack spacing={1.5}>
        <Box
          sx={{
            display: "grid",
            gap: 1.5,
            gridTemplateColumns: { xs: "1fr", sm: "1fr 220px" },
            alignItems: "start",
          }}
        >
          <CoreTextField
            id={searchInputId}
            type="search"
            label="Search Iconify Icons"
            fullWidth
            startIcon="search"
            endAdornmentNode={isFetching ? <CoreSpinner size={16} /> : undefined}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search e.g. scan, camera, cart, rocket..."
            slotProps={{
              htmlInput: {
                autoComplete: "off",
                autoCorrect: "off",
                autoCapitalize: "none",
                spellCheck: false,
              },
            }}
          />

          <CoreTextField
            id={customInputId}
            type="text"
            label="Selected Iconify ID"
            fullWidth
            value={customInput}
            onChange={(e) => handleApplyCustom(e.target.value)}
            placeholder="lucide:scan-line"
            slotProps={{
              htmlInput: {
                autoComplete: "off",
                autoCorrect: "off",
                autoCapitalize: "none",
                spellCheck: false,
                style: { fontFamily: "ui-monospace, monospace", fontSize: "0.75rem" },
              },
            }}
          />
        </Box>

        <Stack
          direction="row"
          spacing={0.75}
          useFlexGap
          role="group"
          aria-label="Filter icon set"
          sx={{ flexWrap: "wrap" }}
        >
          {ICON_PREFIX_FILTERS.map((opt) => {
            const active = prefix === opt.value;
            return (
              <CoreChip
                key={opt.value || "all"}
                variant="outlined"
                clickable
                color={active ? "primary" : "default"}
                label={opt.label}
                aria-pressed={active}
                onClick={() => setPrefix(opt.value)}
              />
            );
          })}
        </Stack>

        <CoreText variant="caption" tone="secondary" aria-live="polite">
          {statusText}
        </CoreText>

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
      </Stack>
    </Paper>
  );
}
