"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { HourlyActivityPoint, WeekdayHourCell } from "@/lib/types";
import { CoreIcon, CoreToggleGroup } from "../core";
import { ChartCard, ChartTooltipContent } from "./ChartCard";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function ActivityClockChart({
  hourlyActivity,
  weekdayHourHeatmap,
}: {
  hourlyActivity: HourlyActivityPoint[];
  weekdayHourHeatmap: WeekdayHourCell[];
}) {
  const theme = useTheme();
  const [mode, setMode] = useState<"hourly" | "matrix">("hourly");
  const [hoveredCell, setHoveredCell] = useState<WeekdayHourCell | null>(null);

  const peakHour = useMemo(() => {
    if (!hourlyActivity.length) return null;
    return hourlyActivity.reduce((best, curr) =>
      curr.events > best.events ? curr : best,
    );
  }, [hourlyActivity]);

  const maxMatrixEvents = useMemo(
    () => weekdayHourHeatmap.reduce((max, c) => Math.max(max, c.events), 1),
    [weekdayHourHeatmap],
  );

  const matrixByDay = useMemo(() => {
    return DAYS.map((dayLabel, dayIndex) => ({
      dayLabel,
      cells: weekdayHourHeatmap
        .filter((c) => c.dayIndex === dayIndex)
        .sort((a, b) => a.hour - b.hour),
    }));
  }, [weekdayHourHeatmap]);

  return (
    <ChartCard
      title="Peak Activity Windows"
      subtitle={
        peakHour && peakHour.events > 0
          ? `Peak hour: ${peakHour.label} (${peakHour.events.toLocaleString()} events)`
          : "Activity cadence by hour of day and weekday"
      }
      icon={<CoreIcon name="clock" size="small" />}
      iconColor={theme.palette.info.main}
      action={
        <CoreToggleGroup
          value={mode}
          onChange={setMode}
          ariaLabel="Activity rhythm view"
          options={[
            { value: "hourly", label: "24h Profile" },
            { value: "matrix", label: "7×24 Matrix" },
          ]}
        />
      }
    >
      {mode === "hourly" ? (
        <Box sx={{ height: 210, width: "100%" }}>
          {hourlyActivity.some((h) => h.events > 0) ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={hourlyActivity}
                margin={{ top: 6, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={theme.palette.divider}
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  stroke={theme.palette.text.secondary}
                  fontSize={10}
                  tickLine={false}
                  axisLine={{ stroke: theme.palette.divider }}
                  interval={2}
                />
                <YAxis
                  stroke={theme.palette.text.secondary}
                  fontSize={10}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: alpha(theme.palette.primary.main, 0.08) }}
                  content={<ChartTooltipContent />}
                />
                <Bar
                  dataKey="pageviews"
                  name="Pageviews"
                  stackId="a"
                  fill={theme.palette.primary.light}
                />
                <Bar
                  dataKey="clicks"
                  name="Clicks"
                  stackId="a"
                  radius={[3, 3, 0, 0]}
                >
                  {hourlyActivity.map((entry) => (
                    <Cell
                      key={entry.hour}
                      fill={
                        peakHour && entry.hour === peakHour.hour
                          ? theme.palette.secondary.main
                          : theme.palette.success.main
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <Box
              sx={{
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Typography variant="body2" color="text.secondary">
                No hourly activity recorded yet.
              </Typography>
            </Box>
          )}
        </Box>
      ) : (
        <Stack spacing={1.5}>
          <Box sx={{ overflowX: "auto", pb: 0.5 }}>
            <Stack spacing={0.5} sx={{ minWidth: 460 }}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "36px repeat(24, minmax(0, 1fr))",
                  gap: 0.5,
                }}
              >
                <span />
                {Array.from({ length: 24 }, (_, hr) => (
                  <Typography
                    key={hr}
                    variant="caption"
                    color="text.secondary"
                    sx={{
                      textAlign: "center",
                      fontSize: "0.625rem",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {hr % 3 === 0 ? String(hr).padStart(2, "0") : ""}
                  </Typography>
                ))}
              </Box>
              {matrixByDay.map((row) => (
                <Box
                  key={row.dayLabel}
                  sx={{
                    display: "grid",
                    gridTemplateColumns: "36px repeat(24, minmax(0, 1fr))",
                    alignItems: "center",
                    gap: 0.5,
                  }}
                >
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ fontWeight: 500, fontSize: "0.7rem" }}
                  >
                    {row.dayLabel}
                  </Typography>
                  {row.cells.map((cell) => {
                    const intensity =
                      cell.events > 0
                        ? Math.max(0.18, cell.events / maxMatrixEvents)
                        : 0;
                    const bg =
                      intensity === 0
                        ? theme.palette.action.hover
                        : alpha(theme.palette.primary.main, Number(intensity.toFixed(2)));

                    return (
                      <Box
                        key={cell.hour}
                        component="button"
                        type="button"
                        onMouseEnter={() => setHoveredCell(cell)}
                        onFocus={() => setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        aria-label={`${cell.dayLabel} ${String(cell.hour).padStart(2, "0")}:00 — ${cell.events} events, ${cell.pageviews} pageviews`}
                        sx={{
                          height: 16,
                          width: "100%",
                          p: 0,
                          borderRadius: 0.5,
                          border: 1,
                          borderColor: "divider",
                          bgcolor: bg,
                          cursor: "pointer",
                          transition: "border-color 100ms ease",
                          "&:hover, &:focus-visible": {
                            borderColor: "secondary.main",
                            outline: "none",
                          },
                        }}
                      />
                    );
                  })}
                </Box>
              ))}
            </Stack>
          </Box>

          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
            }}
          >
            <Typography variant="caption" color="text.secondary">
              {hoveredCell ? (
                <>
                  <Box component="strong" sx={{ color: "text.primary" }}>
                    {hoveredCell.dayLabel}
                  </Box>{" "}
                  at{" "}
                  <Box
                    component="strong"
                    sx={{
                      color: "secondary.main",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {String(hoveredCell.hour).padStart(2, "0")}:00
                  </Box>
                  : {hoveredCell.events.toLocaleString()} events (
                  {hoveredCell.pageviews.toLocaleString()} pageviews)
                </>
              ) : (
                "Hover or focus a cell to inspect hourly intensity"
              )}
            </Typography>
            <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.65rem" }}>
                Low
              </Typography>
              {[0.15, 0.35, 0.6, 0.85, 1].map((op) => (
                <Box
                  key={op}
                  sx={{
                    width: 10,
                    height: 10,
                    borderRadius: 0.5,
                    bgcolor: alpha(theme.palette.primary.main, op),
                  }}
                />
              ))}
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: "0.65rem" }}>
                Peak
              </Typography>
            </Stack>
          </Stack>
        </Stack>
      )}
    </ChartCard>
  );
}
