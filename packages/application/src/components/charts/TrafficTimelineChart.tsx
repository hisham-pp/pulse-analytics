"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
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
import type { TimeRange, TimeSeriesPoint } from "@/lib/types";
import { CoreIcon, CoreToggleGroup } from "../core";
import {
  ChartCard,
  ChartLegendPills,
  ChartTooltipContent,
  type SeriesConfig,
} from "./ChartCard";

interface Props {
  data: TimeSeriesPoint[];
  range: TimeRange;
  loading?: boolean;
}

export function TrafficTimelineChart({ data, range, loading }: Props) {
  const theme = useTheme();
  const [chartType, setChartType] = useState<"area" | "bar">("area");
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(
    () => new Set(["pageviews", "visitors", "clicks", "customEvents"]),
  );

  const seriesMeta = useMemo<
    Array<{
      key: keyof Pick<
        TimeSeriesPoint,
        "pageviews" | "visitors" | "clicks" | "customEvents" | "errors"
      >;
      label: string;
      color: string;
    }>
  >(
    () => [
      { key: "pageviews", label: "Pageviews", color: theme.palette.primary.light },
      { key: "visitors", label: "Visitors", color: theme.palette.secondary.main },
      { key: "clicks", label: "Clicks", color: theme.palette.success.main },
      { key: "customEvents", label: "Special Events", color: theme.palette.warning.main },
      { key: "errors", label: "Errors", color: theme.palette.error.main },
    ],
    [theme.palette],
  );

  const seriesWithTotals: SeriesConfig[] = useMemo(() => {
    return seriesMeta.map((s) => ({
      key: s.key,
      label: s.label,
      color: s.color,
      total: data.reduce((sum, pt) => sum + (pt[s.key] ?? 0), 0),
    }));
  }, [data, seriesMeta]);

  const activeSeries = useMemo(
    () => seriesMeta.filter((s) => visibleKeys.has(s.key)),
    [seriesMeta, visibleKeys],
  );

  function handleToggle(key: string) {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        if (next.size > 1) next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  }

  return (
    <ChartCard
      title={`Traffic, Interactions & Events (${range})`}
      subtitle="Toggle series below or switch between area trend and discrete bars"
      icon={<CoreIcon name="activity" size="small" />}
      iconColor={theme.palette.primary.light}
      action={
        <CoreToggleGroup
          value={chartType}
          onChange={setChartType}
          ariaLabel="Chart display style"
          options={[
            { value: "area", label: "Trend" },
            { value: "bar", label: "Bars" },
          ]}
        />
      }
      footer={
        <ChartLegendPills
          series={seriesWithTotals}
          visibleKeys={visibleKeys}
          onToggle={handleToggle}
        />
      }
    >
      <Box sx={{ height: 288, width: "100%" }}>
        {data.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            {chartType === "area" ? (
              <AreaChart
                data={data}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={theme.palette.divider}
                  vertical={false}
                />
                <XAxis
                  dataKey="bucket"
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: theme.palette.divider }}
                  minTickGap={26}
                  interval="preserveStartEnd"
                />
                <YAxis
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  domain={[0, (dataMax: number) => Math.max(4, Math.ceil(dataMax * 1.12))]}
                />
                <Tooltip content={<ChartTooltipContent />} />
                {activeSeries.map((s) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    fill={s.color}
                    fillOpacity={0.12}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{
                      r: 4,
                      strokeWidth: 2,
                      stroke: theme.palette.background.paper,
                    }}
                    baseValue={0}
                  />
                ))}
              </AreaChart>
            ) : (
              <BarChart
                data={data}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={theme.palette.divider}
                  vertical={false}
                />
                <XAxis
                  dataKey="bucket"
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: theme.palette.divider }}
                  minTickGap={26}
                  interval="preserveStartEnd"
                />
                <YAxis
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                  content={<ChartTooltipContent />}
                />
                {activeSeries.map((s) => (
                  <Bar
                    key={s.key}
                    dataKey={s.key}
                    name={s.label}
                    fill={s.color}
                    radius={[3, 3, 0, 0]}
                    maxBarSize={24}
                  />
                ))}
              </BarChart>
            )}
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
              {loading
                ? "Loading telemetry series..."
                : "No traffic recorded in this time range yet."}
            </Typography>
          </Box>
        )}
      </Box>
    </ChartCard>
  );
}
