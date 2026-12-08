"use client";

import { useMemo, useState, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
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
import { CoreButton, CoreIconButton } from "@/components/core/CoreButton";
import { CoreSectionCard } from "@/components/core/CoreCard";
import { CoreEmptyState } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";
import { CoreIconify } from "@/components/core/CoreIconify";
import { CoreTextField } from "@/components/core/CoreInput";
import { CoreDialog } from "@/components/core/CoreOverlay";
import { CoreTabs } from "@/components/core/CoreTabs";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";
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
    <Stack direction="row" spacing={0.25} sx={{ flexShrink: 0, alignItems: "center" }}>
      <CoreIconButton
        icon={isCopied ? "check" : "copy"}
        iconSize={14}
        size="small"
        onClick={() => onCopy(row.key, row.filterValue)}
        aria-label={`Copy ${row.displayLabel}`}
        title={isCopied ? "Copied" : `Copy ${row.displayLabel}`}
        sx={{
          p: 0.5,
          color: isCopied ? "success.light" : "text.secondary",
        }}
      />
      {row.filterKey && onToggleFilter && (
        <CoreIconButton
          icon="filter"
          iconSize={14}
          size="small"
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
          sx={{
            p: 0.5,
            color: isFiltered ? "primary.light" : "text.secondary",
            bgcolor: isFiltered ? "rgba(59, 130, 246, 0.16)" : "transparent",
          }}
        />
      )}
    </Stack>
  );
}

function BreakdownRowList({
  rows,
  maxMetric,
  metricMode,
  filters,
  copiedKey,
  onCopy,
  onToggleFilter,
}: {
  rows: NormalizedBreakdownRow[];
  maxMetric: number;
  metricMode: "events-first" | "visitors-only";
  filters?: FilterState;
  copiedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onToggleFilter?: FilterToggleHandler;
}) {
  const theme = useTheme();

  return (
    <Stack component="ul" spacing={1} sx={{ m: 0, p: 0, listStyle: "none" }}>
      {rows.map((row) => {
        const value = metricMode === "events-first" ? row.events : row.visitors;
        const pct = Math.max(4, Math.round((value / maxMetric) * 100));
        const isFiltered = Boolean(
          row.filterKey && filters?.[row.filterKey] === row.filterValue,
        );

        return (
          <Box component="li" key={row.key}>
            <Paper
              variant="outlined"
              sx={{
                position: "relative",
                overflow: "hidden",
                bgcolor: "background.default",
                borderColor: isFiltered ? "primary.main" : "divider",
              }}
            >
              <Box
                aria-hidden="true"
                sx={{
                  position: "absolute",
                  inset: "0 auto 0 0",
                  width: `${pct}%`,
                  bgcolor: isFiltered
                    ? alpha(theme.palette.primary.main, 0.22)
                    : alpha(theme.palette.primary.main, 0.1),
                  pointerEvents: "none",
                }}
              />
              <Stack
                direction="row"
                spacing={1}
                sx={{
                  position: "relative",
                  px: 1.5,
                  py: 0.85,
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <Stack
                  direction="row"
                  spacing={1}
                  sx={{ alignItems: "center", minWidth: 0, flex: 1 }}
                >
                  {row.icon}
                  <Typography
                    variant="caption"
                    noWrap
                    sx={{ fontWeight: 500, color: "text.primary" }}
                  >
                    {row.displayLabel}
                  </Typography>
                  {row.sublabel && (
                    <Typography variant="caption" color="text.secondary" noWrap>
                      / {row.sublabel}
                    </Typography>
                  )}
                </Stack>

                <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
                  <RowActions
                    row={row}
                    isFiltered={isFiltered}
                    copiedKey={copiedKey}
                    onCopy={onCopy}
                    onToggleFilter={onToggleFilter}
                  />
                  {metricMode === "events-first" ? (
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ fontVariantNumeric: "tabular-nums" }}
                    >
                      <Box component="strong" sx={{ color: "text.primary", fontWeight: 600 }}>
                        {row.events.toLocaleString()}
                      </Box>{" "}
                      ({row.visitors})
                    </Typography>
                  ) : (
                    <Typography
                      variant="caption"
                      sx={{
                        fontWeight: 600,
                        color: "text.primary",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {row.visitors.toLocaleString()}
                    </Typography>
                  )}
                </Stack>
              </Stack>
            </Paper>
          </Box>
        );
      })}
    </Stack>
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
  const theme = useTheme();
  const [search, setSearch] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const showSearch = rows.length > MAX_CARD_ITEMS;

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
    <CoreDialog
      open={open}
      onClose={() => {
        setSearch("");
        onClose();
      }}
      title={title}
      subtitle={`${rows.length} entries · Visitors & ${secondaryMetricLabel}`}
      maxWidth="sm"
      contentSx={{
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        minHeight: 0,
      }}
      actions={
        <CoreButton
          variant="outlined"
          onClick={() => {
            setSearch("");
            onClose();
          }}
        >
          Close
        </CoreButton>
      }
    >
      <Stack spacing={2} sx={{ flex: "1 1 auto", minHeight: 0 }}>
        {showSearch && (
          <CoreTextField
            type="search"
            fullWidth
            startIcon="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${title.toLowerCase()}...`}
            sx={{ flexShrink: 0 }}
            slotProps={{
              htmlInput: {
                "aria-label": `Search ${title}`,
              },
            }}
          />
        )}

        <Stack
          direction="row"
          sx={{
            justifyContent: "space-between",
            px: 1,
            color: "text.secondary",
            flexShrink: 0,
          }}
        >
          <Typography variant="caption" sx={{ fontWeight: 600, textTransform: "uppercase" }}>
            Item
          </Typography>
          <Stack direction="row" spacing={3}>
            <Typography
              variant="caption"
              sx={{ width: 88, textAlign: "right", fontWeight: 600, textTransform: "uppercase" }}
            >
              Visitors
            </Typography>
            <Typography
              variant="caption"
              sx={{ width: 64, textAlign: "right", fontWeight: 600, textTransform: "uppercase" }}
            >
              {secondaryMetricLabel}
            </Typography>
          </Stack>
        </Stack>

        <Divider sx={{ flexShrink: 0 }} />

        {filteredRows.length === 0 ? (
          <CoreEmptyState title={`No matching ${title.toLowerCase()} found`} />
        ) : (
          <Stack
            component="ul"
            spacing={1}
            sx={{
              m: 0,
              p: 0,
              pr: 0.5,
              listStyle: "none",
              flex: "1 1 auto",
              minHeight: 0,
              maxHeight: 420,
              overflowY: "auto",
            }}
          >
            {filteredRows.map((row) => {
              const barPct = Math.max(4, Math.round((row.visitors / maxVisitors) * 100));
              const sharePct =
                totalVisitors > 0 ? Math.round((row.visitors / totalVisitors) * 100) : 0;
              const isFiltered = Boolean(
                row.filterKey && filters?.[row.filterKey] === row.filterValue,
              );

              return (
                <Box component="li" key={row.key}>
                  <Paper
                    variant="outlined"
                    sx={{
                      position: "relative",
                      overflow: "hidden",
                      bgcolor: "background.default",
                      borderColor: isFiltered ? "primary.main" : "divider",
                    }}
                  >
                    <Box
                      aria-hidden="true"
                      sx={{
                        position: "absolute",
                        inset: "0 auto 0 0",
                        width: `${barPct}%`,
                        bgcolor: isFiltered
                          ? alpha(theme.palette.primary.main, 0.22)
                          : alpha(theme.palette.primary.main, 0.1),
                        pointerEvents: "none",
                      }}
                    />
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{
                        position: "relative",
                        px: 1.5,
                        py: 1,
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", minWidth: 0, flex: 1 }}
                      >
                        {row.icon}
                        <Typography variant="caption" noWrap sx={{ fontWeight: 500 }}>
                          {row.displayLabel}
                        </Typography>
                        {row.sublabel && (
                          <Typography variant="caption" color="text.secondary" noWrap>
                            / {row.sublabel}
                          </Typography>
                        )}
                      </Stack>

                      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", flexShrink: 0 }}>
                        <RowActions
                          row={row}
                          isFiltered={isFiltered}
                          copiedKey={copiedKey}
                          onCopy={handleCopy}
                          onToggleFilter={onToggleFilter}
                        />
                        <Stack
                          direction="row"
                          spacing={3}
                          sx={{
                            alignItems: "center",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          <Typography variant="caption" sx={{ width: 88, textAlign: "right" }}>
                            <Box component="span" sx={{ color: "text.secondary", mr: 0.75 }}>
                              {row.visitors > 0 && sharePct === 0 ? "<1%" : `${sharePct}%`}
                            </Box>
                            <Box component="strong">{row.visitors.toLocaleString()}</Box>
                          </Typography>
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ width: 64, textAlign: "right" }}
                          >
                            {row.events.toLocaleString()}
                          </Typography>
                        </Stack>
                      </Stack>
                    </Stack>
                  </Paper>
                </Box>
              );
            })}
          </Stack>
        )}
      </Stack>
    </CoreDialog>
  );
}

function formatDeviceLabel(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (!clean) return "Desktop";
  if (clean === "smarttv" || clean === "tv") return "Smart TV";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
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
          kind === "country"
            ? formatCountryName(item.label)
            : kind === "device"
              ? formatDeviceLabel(item.label)
              : item.label,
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
      <CoreSectionCard
        title={title}
        action={
          <Typography variant="caption" color="text.secondary">
            Events / Visitors
          </Typography>
        }
        footer={
          hasOverflow ? (
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <CoreButton
                size="small"
                variant="text"
                startIconName="expand"
                onClick={() => setExpanded(true)}
                aria-label={`View all ${title} (${rows.length})`}
              >
                View all {rows.length}
              </CoreButton>
            </Box>
          ) : undefined
        }
      >
        {visibleRows.length === 0 ? (
          <CoreEmptyState title={emptyLabel} />
        ) : (
          <BreakdownRowList
            rows={visibleRows}
            maxMetric={maxEvents}
            metricMode="events-first"
            filters={filters}
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onToggleFilter={onToggleFilter}
          />
        )}
      </CoreSectionCard>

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
            <Box
              component="span"
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                width: 20,
                height: 20,
                borderRadius: 0.75,
                bgcolor: "rgba(255, 255, 255, 0.05)",
                flexShrink: 0,
              }}
            >
              {mappedSource ? (
                <CoreIconify
                  icon={mappedSource.icon}
                  color={mappedSource.color}
                  size={14}
                />
              ) : (
                <CoreIcon
                  name="label"
                  size={14}
                  sx={{ color: MUTED_ICON_COLORS.primary }}
                />
              )}
            </Box>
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

  const activeRows = activeTab === "referrers" ? referrerRows : utmRows;
  const activeTitle =
    activeTab === "referrers" ? "Referrers" : "UTM Parameters";

  return (
    <>
      <CoreSectionCard
        padding={2}
        footer={
          activeRows.length > MAX_CARD_ITEMS ? (
            <Box sx={{ display: "flex", justifyContent: "center" }}>
              <CoreButton
                size="small"
                variant="text"
                startIconName="expand"
                onClick={() => setExpanded(true)}
                aria-label={`View all ${activeTitle} (${activeRows.length})`}
              >
                View all {activeRows.length}
              </CoreButton>
            </Box>
          ) : undefined
        }
      >
        <Stack
          direction="row"
          sx={{
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid",
            borderColor: "divider",
            mb: 2,
          }}
        >
          <CoreTabs
            variant="underline"
            value={activeTab}
            onChange={setActiveTab}
            ariaLabel="Referrer and UTM views"
            options={[
              { value: "referrers", label: "Referrers" },
              { value: "utm", label: "UTM Parameters" },
            ]}
          />
          <Typography variant="caption" color="text.secondary" sx={{ pr: 0.5 }}>
            Visitors
          </Typography>
        </Stack>

        {activeTab === "referrers" ? (
          visibleReferrers.length === 0 ? (
            <CoreEmptyState title="No referrers recorded yet" />
          ) : (
            <BreakdownRowList
              rows={visibleReferrers}
              maxMetric={maxReferrerVisitors}
              metricMode="visitors-only"
              filters={filters}
              copiedKey={copiedKey}
              onCopy={handleCopy}
              onToggleFilter={onToggleFilter}
            />
          )
        ) : visibleUtm.length === 0 ? (
          <CoreEmptyState title="No UTM parameters recorded yet" />
        ) : (
          <BreakdownRowList
            rows={visibleUtm}
            maxMetric={maxUtmVisitors}
            metricMode="visitors-only"
            filters={filters}
            copiedKey={copiedKey}
            onCopy={handleCopy}
            onToggleFilter={onToggleFilter}
          />
        )}
      </CoreSectionCard>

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
