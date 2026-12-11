"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
import {
  TrendingDown,
  Layers,
  Users,
  Clock,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  ActivityPoint,
  BreakdownItem,
  CohortRow,
  PathTransitionEdge,
  ScrollPageItem,
  UtmAttributionItem,
} from "@/lib/types";
import {
  ChartCard,
  ChartLegendPills,
  ChartTooltipContent,
  type SeriesConfig,
} from "@/components/charts/ChartCard";
import {
  EntryExitComparisonChart,
  PathFlowDiagram,
} from "@/components/charts/PathFlowDiagram";
import {
  CohortRetentionMatrix,
  ScrollDepthChart,
} from "@/components/charts/CohortAndScrollCharts";
import { StatsCard } from "@/components/StatsCard";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";
import { CoreChip } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";

interface BehaviorMetrics {
  bounceRate: number;
  avgSessionDepth: number;
  newVisitors: number;
  returningVisitors: number;
  avgActiveMs?: number;
  avgDurationMs?: number;
  activitySeries: ActivityPoint[];
  cohorts?: CohortRow[];
  scrollByPage?: ScrollPageItem[];
  utmAttribution?: UtmAttributionItem[];
  entryPages: BreakdownItem[];
  exitPages: BreakdownItem[];
  pathTransitions: PathTransitionEdge[];
}

interface Props {
  metrics: BehaviorMetrics;
}

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

export function BehaviorTab({ metrics }: Props) {
  const theme = useTheme();
  const [visibleActivity, setVisibleActivity] = useState<Set<string>>(
    () => new Set(["dau", "wau", "mau"]),
  );

  const activitySeriesMeta = useMemo(
    () =>
      [
        { key: "mau", label: "MAU (30d)", color: theme.palette.warning.main },
        { key: "wau", label: "WAU (7d)", color: theme.palette.success.main },
        { key: "dau", label: "DAU (1d)", color: theme.palette.primary.light },
      ] as const,
    [theme.palette],
  );

  const latestActivity = metrics.activitySeries[metrics.activitySeries.length - 1];
  const stickiness =
    latestActivity && latestActivity.mau > 0
      ? Math.round((latestActivity.dau / latestActivity.mau) * 100)
      : 0;

  const totalTrackedVisitors = metrics.newVisitors + metrics.returningVisitors;
  const returningShare =
    totalTrackedVisitors > 0
      ? Math.round((metrics.returningVisitors / totalTrackedVisitors) * 100)
      : 0;

  const seriesPills: SeriesConfig[] = useMemo(
    () =>
      activitySeriesMeta.map((s) => ({
        key: s.key,
        label: s.label,
        color: s.color,
        total: latestActivity ? latestActivity[s.key] : 0,
      })),
    [activitySeriesMeta, latestActivity],
  );

  function toggleActivityKey(key: string) {
    setVisibleActivity((prev) => {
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
    <Stack spacing={3}>
      {/* Behavioral KPIs */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Bounce Rate"
            value={`${metrics.bounceRate.toFixed(1)}%`}
            subtitle="Single-page sessions"
            icon={<TrendingDown className="h-4 w-4" />}
            iconColor={MUTED_ICON_COLORS.warning}
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Avg Session Depth"
            value={metrics.avgSessionDepth.toFixed(2)}
            subtitle="Pageviews per session"
            icon={<Layers className="h-4 w-4" />}
            iconColor={MUTED_ICON_COLORS.indigo}
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Returning vs New"
            value={`${returningShare}%`}
            subtitle={`${metrics.returningVisitors.toLocaleString()} returning · ${metrics.newVisitors.toLocaleString()} new`}
            icon={<Users className="h-4 w-4" />}
            iconColor={MUTED_ICON_COLORS.secondary}
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Stickiness & Active Time"
            value={`${stickiness}%`}
            subtitle={`DAU/MAU · Active ${formatDuration(metrics.avgActiveMs ?? 0)}`}
            icon={<Clock className="h-4 w-4" />}
            iconColor={MUTED_ICON_COLORS.secondary}
            size="small"
          />
        </Grid>
      </Grid>

      {/* DAU/WAU/MAU Chart */}
      <ChartCard
        title="Active Users (DAU / WAU / MAU)"
        subtitle="Rolling 1-day, 7-day, and 30-day unique active visitors"
        icon={<CoreIcon name="activity" size="small" />}
        iconColor={theme.palette.primary.light}
        action={
          <CoreChip
            size="small"
            variant="outlined"
            color="primary"
            label={`Stickiness: ${stickiness}%`}
          />
        }
        footer={
          <ChartLegendPills
            series={seriesPills}
            visibleKeys={visibleActivity}
            onToggle={toggleActivityKey}
          />
        }
      >
        <Box sx={{ height: 288, width: "100%" }}>
          {metrics.activitySeries.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={metrics.activitySeries}
                margin={{ top: 8, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke={theme.palette.divider}
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: theme.palette.divider }}
                  minTickGap={24}
                  interval="preserveStartEnd"
                  tickFormatter={(value: string) =>
                    new Date(`${value}T00:00:00Z`).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })
                  }
                />
                <YAxis
                  stroke={theme.palette.text.secondary}
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(v) =>
                        new Date(`${String(v)}T00:00:00Z`).toLocaleDateString(
                          "en-US",
                          {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            timeZone: "UTC",
                          },
                        )
                      }
                    />
                  }
                />
                {activitySeriesMeta
                  .filter((s) => visibleActivity.has(s.key))
                  .map((s) => (
                    <Area
                      key={s.key}
                      type="monotone"
                      dataKey={s.key}
                      stroke={s.color}
                      strokeWidth={2}
                      fillOpacity={0.12}
                      fill={s.color}
                      name={s.label}
                      dot={false}
                    />
                  ))}
              </AreaChart>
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
                No active user history recorded in this range yet.
              </Typography>
            </Box>
          )}
        </Box>
      </ChartCard>

      {/* Interactive User Navigation Flow Diagram */}
      <PathFlowDiagram transitions={metrics.pathTransitions} />

      {/* Entry/Exit Paired Bar + Weekly Cohort Retention Matrix */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <EntryExitComparisonChart
            entryPages={metrics.entryPages}
            exitPages={metrics.exitPages}
            utmAttribution={metrics.utmAttribution}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <CohortRetentionMatrix cohorts={metrics.cohorts ?? []} />
        </Grid>
      </Grid>

      {/* Scroll Depth & Page Dwell Time */}
      <ScrollDepthChart scrollByPage={metrics.scrollByPage ?? []} />
    </Stack>
  );
}
