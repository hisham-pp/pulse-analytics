"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import type { BreakdownItem, EventTypeBreakdownItem } from "@/lib/types";
import { CoreChip, CoreIcon, CoreToggleGroup, CoreTooltip } from "../core";
import { ChartCard, ChartTooltipContent } from "./ChartCard";

function titleCaseDevice(raw: string): string {
  const clean = raw.trim().toLowerCase();
  if (!clean) return "Desktop";
  if (clean === "smarttv" || clean === "tv") return "Smart TV";
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

const EVENT_TYPE_LABELS: Record<string, { label: string; color: string }> = {
  pageview: { label: "Pageviews", color: "#818cf8" },
  click: { label: "Clicks", color: "#10b981" },
  scroll: { label: "Scrolls", color: "#38bdf8" },
  leave: { label: "Page Leaves", color: "#64748b" },
  custom: { label: "Special Events", color: "#f59e0b" },
  web_vital: { label: "Web Vitals", color: "#38bdf8" },
  rage_click: { label: "Rage Clicks", color: "#ef4444" },
  dead_click: { label: "Dead Clicks", color: "#f59e0b" },
  outbound: { label: "Outbound", color: "#a78bfa" },
  download: { label: "Downloads", color: "#fb923c" },
  form_submit: { label: "Form Submits", color: "#34d399" },
  form_abandon: { label: "Form Abandons", color: "#f87171" },
  error: { label: "JS Errors", color: "#ef4444" },
};

export function AudienceCompositionCard({
  devices,
  newVisitors,
  returningVisitors,
  avgActiveMs,
  avgIdleMs,
  onSelectDevice,
  activeDevice,
}: {
  devices: BreakdownItem[];
  newVisitors: number;
  returningVisitors: number;
  avgActiveMs: number;
  avgIdleMs: number;
  onSelectDevice?: (deviceRaw: string) => void;
  activeDevice?: string | null;
}) {
  const theme = useTheme();
  const [view, setView] = useState<"devices" | "audience" | "engagement">("devices");

  const chartPalette = useMemo(
    () => [
      theme.palette.primary.light,
      theme.palette.secondary.main,
      theme.palette.success.main,
      theme.palette.warning.main,
      theme.palette.error.light,
      "#a78bfa",
      "#94a3b8",
    ],
    [theme.palette],
  );

  const slices = useMemo(() => {
    if (view === "devices") {
      return devices.map((d, idx) => ({
        rawKey: d.label,
        name: titleCaseDevice(d.label),
        value: d.count,
        visitors: d.uniqueVisitors,
        color: chartPalette[idx % chartPalette.length],
      }));
    }
    if (view === "audience") {
      return [
        {
          rawKey: "new",
          name: "New Visitors",
          value: newVisitors,
          visitors: newVisitors,
          color: theme.palette.secondary.main,
        },
        {
          rawKey: "returning",
          name: "Returning",
          value: returningVisitors,
          visitors: returningVisitors,
          color: theme.palette.primary.light,
        },
      ].filter((s) => s.value > 0);
    }
    const activeSec = Math.round(avgActiveMs / 1000);
    const idleSec = Math.round(avgIdleMs / 1000);
    return [
      {
        rawKey: "active",
        name: "Active Time (s)",
        value: activeSec,
        visitors: activeSec,
        color: theme.palette.success.main,
      },
      {
        rawKey: "idle",
        name: "Idle / Background (s)",
        value: idleSec,
        visitors: idleSec,
        color: theme.palette.text.secondary,
      },
    ].filter((s) => s.value > 0);
  }, [
    view,
    devices,
    newVisitors,
    returningVisitors,
    avgActiveMs,
    avgIdleMs,
    chartPalette,
    theme.palette,
  ]);

  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const centerValue =
    view === "engagement" ? `${total}s` : total.toLocaleString();
  const centerCaption =
    view === "devices"
      ? "Pageviews"
      : view === "audience"
        ? "Visitors"
        : "Avg Session";

  return (
    <ChartCard
      title="Composition & Split"
      subtitle="Device share, returning rate & active dwell ratio"
      icon={<CoreIcon name="pieChart" size="small" />}
      iconColor={theme.palette.secondary.main}
      action={
        <CoreToggleGroup
          value={view}
          onChange={setView}
          ariaLabel="Composition dimension"
          options={[
            { value: "devices", label: "Devices" },
            { value: "audience", label: "Loyalty" },
            { value: "engagement", label: "Dwell" },
          ]}
        />
      }
    >
      {slices.length === 0 ? (
        <Box
          sx={{
            height: 208,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            No composition telemetry recorded yet.
          </Typography>
        </Box>
      ) : (
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "172px 1fr" },
            gap: 2,
            alignItems: "center",
          }}
        >
          <Box sx={{ position: "relative", mx: "auto", width: 172, height: 172 }}>
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={74}
                  paddingAngle={3}
                  stroke={theme.palette.background.paper}
                  strokeWidth={2}
                >
                  {slices.map((s) => (
                    <Cell
                      key={s.rawKey}
                      fill={s.color}
                      style={{
                        cursor:
                          view === "devices" && onSelectDevice
                            ? "pointer"
                            : "default",
                      }}
                      onClick={() => {
                        if (view === "devices" && onSelectDevice) {
                          onSelectDevice(s.rawKey);
                        }
                      }}
                    />
                  ))}
                </Pie>
                <Tooltip content={<ChartTooltipContent />} />
              </PieChart>
            </ResponsiveContainer>
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                pointerEvents: "none",
              }}
            >
              <Typography
                variant="h6"
                sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
              >
                {centerValue}
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                sx={{
                  fontSize: "0.65rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                }}
              >
                {centerCaption}
              </Typography>
            </Box>
          </Box>

          <Stack spacing={1} component="ul" sx={{ m: 0, p: 0, listStyle: "none" }}>
            {slices.map((s) => {
              const pct = total > 0 ? Math.round((s.value / total) * 100) : 0;
              const isClickable = view === "devices" && Boolean(onSelectDevice);
              const isSelected =
                view === "devices" && activeDevice === s.rawKey;
              return (
                <li key={s.rawKey}>
                  <Paper
                    variant="outlined"
                    component={isClickable ? "button" : "div"}
                    type={isClickable ? "button" : undefined}
                    onClick={
                      isClickable ? () => onSelectDevice?.(s.rawKey) : undefined
                    }
                    sx={{
                      width: "100%",
                      px: 1.5,
                      py: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 1.5,
                      textAlign: "left",
                      cursor: isClickable ? "pointer" : "default",
                      bgcolor: isSelected
                        ? alpha(theme.palette.primary.main, 0.12)
                        : "background.default",
                      borderColor: isSelected ? "primary.main" : "divider",
                      transition: "border-color 120ms ease, background-color 120ms ease",
                      "&:hover": isClickable
                        ? { borderColor: "primary.light" }
                        : undefined,
                    }}
                  >
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", minWidth: 0 }}
                    >
                      <Box
                        aria-hidden="true"
                        sx={{
                          width: 9,
                          height: 9,
                          borderRadius: "50%",
                          flexShrink: 0,
                          bgcolor: s.color,
                        }}
                      />
                      <Typography variant="caption" noWrap sx={{ fontWeight: 500 }}>
                        {s.name}
                      </Typography>
                    </Stack>
                    <Typography
                      variant="caption"
                      color="text.secondary"
                      sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}
                    >
                      <Box
                        component="strong"
                        sx={{ color: "text.primary", fontWeight: 600 }}
                      >
                        {pct}%
                      </Box>{" "}
                      ({view === "engagement" ? `${s.value}s` : s.value.toLocaleString()})
                    </Typography>
                  </Paper>
                </li>
              );
            })}
          </Stack>
        </Box>
      )}
    </ChartCard>
  );
}

export function EventMixChart({
  items,
}: {
  items: EventTypeBreakdownItem[];
}) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  const topItems = items.slice(0, 8);

  return (
    <ChartCard
      title="Telemetry Signal Mix"
      subtitle="Proportional volume across captured event categories"
      icon={<CoreIcon name="layers" size="small" />}
      iconColor="#a855f7"
      action={
        <CoreChip
          size="small"
          variant="outlined"
          label={`${total.toLocaleString()} events`}
        />
      }
    >
      {items.length === 0 ? (
        <Box
          sx={{
            height: 176,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography variant="body2" color="text.secondary">
            No telemetry signals recorded yet.
          </Typography>
        </Box>
      ) : (
        <Stack spacing={2}>
          <Box
            role="img"
            aria-label={`Event distribution across ${topItems.length} categories`}
            sx={{
              display: "flex",
              height: 12,
              width: "100%",
              overflow: "hidden",
              borderRadius: 1,
              bgcolor: "background.default",
              border: 1,
              borderColor: "divider",
            }}
          >
            {topItems.map((item) => {
              const meta = EVENT_TYPE_LABELS[item.eventType] ?? {
                label: item.eventType,
                color: "#94a3b8",
              };
              const pct = total > 0 ? (item.count / total) * 100 : 0;
              return (
                <CoreTooltip
                  key={item.eventType}
                  title={`${meta.label}: ${item.count.toLocaleString()} (${pct.toFixed(1)}%)`}
                >
                  <Box
                    sx={{
                      width: `${Math.max(1.5, pct)}%`,
                      height: "100%",
                      bgcolor: meta.color,
                      borderRight: 1,
                      borderColor: "background.paper",
                      "&:last-of-type": { borderRight: 0 },
                    }}
                  />
                </CoreTooltip>
              );
            })}
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
              gap: 1,
            }}
          >
            {topItems.map((item) => {
              const meta = EVENT_TYPE_LABELS[item.eventType] ?? {
                label: item.eventType,
                color: "#94a3b8",
              };
              const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
              return (
                <Paper
                  key={item.eventType}
                  variant="outlined"
                  sx={{
                    px: 1.5,
                    py: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 1,
                    bgcolor: "background.default",
                  }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "center", minWidth: 0 }}
                  >
                    <Box
                      aria-hidden="true"
                      sx={{
                        width: 9,
                        height: 9,
                        borderRadius: 0.5,
                        flexShrink: 0,
                        bgcolor: meta.color,
                      }}
                    />
                    <Typography variant="caption" noWrap sx={{ fontWeight: 500 }}>
                      {meta.label}
                    </Typography>
                  </Stack>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ flexShrink: 0, fontVariantNumeric: "tabular-nums" }}
                  >
                    <Box
                      component="strong"
                      sx={{ color: "text.primary", fontWeight: 600 }}
                    >
                      {item.count.toLocaleString()}
                    </Box>{" "}
                    ({pct}%)
                  </Typography>
                </Paper>
              );
            })}
          </Box>
        </Stack>
      )}
    </ChartCard>
  );
}
