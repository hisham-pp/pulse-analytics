"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Box from "@mui/material/Box";
import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import {
  buildScopedSearchParams,
  useDashboardSummary,
} from "@/hooks/useDashboardContext";
import { BreakdownCard, ReferrersCard } from "@/components/OverviewBreakdowns";
import {
  buildSpecialEventMap,
  SpecialEventBadge,
} from "@/components/SpecialEventBadge";
import { MicroSparkline } from "@/components/charts/ChartCard";
import { TrafficTimelineChart } from "@/components/charts/TrafficTimelineChart";
import {
  AudienceCompositionCard,
  EventMixChart,
} from "@/components/charts/AudienceAndDeviceCharts";
import { ActivityClockChart } from "@/components/charts/ActivityClockChart";
import { WebVitalsGauges } from "@/components/charts/WebVitalsPanel";
import { CoreButton } from "@/components/core/CoreButton";
import {
  CoreCard,
  CoreSectionCard,
  CoreStatCard,
} from "@/components/core/CoreCard";
import { CoreChip, CoreEmptyState } from "@/components/core/CoreFeedback";
import { CoreIcon, type CoreIconName } from "@/components/core/CoreIcon";
import { useGetSpecialEventsQuery } from "@/store/services/analyticsApi";

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

export default function OverviewPage() {
  const theme = useTheme();
  const searchParams = useSearchParams();
  const {
    selectedAppId,
    range,
    filters,
    toggleFilter,
    data: summary,
    isLoading: loading,
  } = useDashboardSummary(15000);
  const { data: specialEvents = [] } = useGetSpecialEventsQuery(selectedAppId, {
    skip: !selectedAppId,
  });

  const queryStr = buildScopedSearchParams(searchParams, selectedAppId).toString();
  const specialEventsHref = queryStr
    ? `/special-events?${queryStr}`
    : "/special-events";
  const performanceHref = queryStr
    ? `/performance?${queryStr}`
    : "/performance";

  const specialOverviewRows = useMemo(() => {
    const defMap = buildSpecialEventMap(specialEvents);
    const statsMap = new Map(
      (summary?.customEvents ?? []).map((c) => [c.eventName, c]),
    );
    const seen = new Set<string>();
    const rows: Array<{
      eventKey: string;
      definition: (typeof specialEvents)[number] | undefined;
      count: number;
      uniqueVisitors: number;
    }> = [];

    for (const def of specialEvents) {
      seen.add(def.event_key);
      const stats = statsMap.get(def.event_key);
      rows.push({
        eventKey: def.event_key,
        definition: def,
        count: stats?.count ?? 0,
        uniqueVisitors: stats?.uniqueVisitors ?? 0,
      });
    }
    for (const item of summary?.customEvents ?? []) {
      if (seen.has(item.eventName)) continue;
      rows.push({
        eventKey: item.eventName,
        definition: defMap.get(item.eventName),
        count: item.count,
        uniqueVisitors: item.uniqueVisitors,
      });
    }
    return rows.sort((a, b) => b.count - a.count);
  }, [specialEvents, summary?.customEvents]);

  const sparkSeries = useMemo(() => {
    const ts = summary?.timeseries ?? [];
    return {
      pageviews: ts.map((p) => p.pageviews),
      visitors: ts.map((p) => p.visitors),
      clicks: ts.map((p) => p.clicks),
      custom: ts.map((p) => p.customEvents),
    };
  }, [summary?.timeseries]);

  if (!selectedAppId) {
    return (
      <CoreCard sx={{ maxWidth: 520, mx: "auto", mt: 6 }}>
        <CardContent>
          <CoreEmptyState
            icon={<CoreIcon name="barChart" size={36} />}
            title="No application selected"
            description="Select an app from the top-bar project selector or create a new one to view telemetry."
          />
        </CardContent>
      </CoreCard>
    );
  }

  const totalViews = summary?.totalPageviews ?? 0;
  const totalClicks = summary?.totalClicks ?? 0;
  const clickRatio =
    totalViews > 0 ? `${(totalClicks / totalViews).toFixed(2)}× / view` : "—";

  const kpis: Array<{
    label: string;
    value: string | number;
    sub: string;
    icon: CoreIconName;
    color: string;
    spark?: number[];
  }> = [
      {
        label: "Pageviews",
        value: totalViews,
        sub: `${(summary?.avgSessionDepth ?? 0).toFixed(1)} pages / session`,
        icon: "barChart",
        color: theme.palette.primary.light,
        spark: sparkSeries.pageviews,
      },
      {
        label: "Unique Visitors",
        value: summary?.uniqueVisitors ?? 0,
        sub: `${summary?.newVisitors ?? 0} new · ${summary?.returningVisitors ?? 0} returning`,
        icon: "users",
        color: theme.palette.secondary.main,
        spark: sparkSeries.visitors,
      },
      {
        label: "Sessions",
        value: summary?.totalSessions ?? 0,
        sub: `Bounce ${(summary?.bounceRate ?? 0).toFixed(1)}%`,
        icon: "globe",
        color: "#a855f7",
        spark: sparkSeries.visitors,
      },
      {
        label: "Total Clicks",
        value: totalClicks,
        sub: clickRatio,
        icon: "click",
        color: theme.palette.success.main,
        spark: sparkSeries.clicks,
      },
      {
        label: "Goal Rate",
        value: `${(summary?.goalConversionRate ?? 0).toFixed(1)}%`,
        sub: `${summary?.goalConversionSessions ?? 0} goal sessions`,
        icon: "autoAwesome",
        color: theme.palette.warning.main,
        spark: sparkSeries.custom,
      },
      {
        label: "Avg. Dwell",
        value: formatDuration(summary?.avgDurationMs ?? 0),
        sub: `Active ${formatDuration(summary?.avgActiveMs ?? 0)} · ${summary?.identifiedUsers ?? 0} ID'd`,
        icon: "clock",
        color: theme.palette.info.main,
      },
    ];

  return (
    <Stack spacing={3}>
      {/* KPI Strip */}
      <Grid container spacing={2}>
        {kpis.map((kpi) => (
          <Grid key={kpi.label} size={{ xs: 6, sm: 4, xl: 2 }}>
            <CoreStatCard
              label={kpi.label}
              value={kpi.value}
              subtitle={kpi.sub}
              icon={kpi.icon}
              iconColor={kpi.color}
              badge={
                kpi.spark && kpi.spark.length > 1 ? (
                  <MicroSparkline values={kpi.spark} color={kpi.color} />
                ) : undefined
              }
            />
          </Grid>
        ))}
      </Grid>

      {/* Main Traffic & Telemetry Timeline */}
      <TrafficTimelineChart
        data={summary?.timeseries ?? []}
        range={range}
        loading={loading}
      />

      {/* Composition & Activity Rhythm */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <AudienceCompositionCard
            devices={summary?.devices ?? []}
            newVisitors={summary?.newVisitors ?? 0}
            returningVisitors={summary?.returningVisitors ?? 0}
            avgActiveMs={summary?.avgActiveMs ?? 0}
            avgIdleMs={summary?.avgIdleMs ?? 0}
            activeDevice={filters.device}
            onSelectDevice={(dev) => toggleFilter("device", dev)}
          />
        </Grid>
        <Grid size={{ xs: 12, lg: 6 }}>
          <ActivityClockChart
            hourlyActivity={summary?.hourlyActivity ?? []}
            weekdayHourHeatmap={summary?.weekdayHourHeatmap ?? []}
          />
        </Grid>
      </Grid>

      {/* Telemetry Signal Mix + Core Web Vitals Overview */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 5 }}>
          <EventMixChart items={summary?.eventTypeBreakdown ?? []} />
        </Grid>
        <Grid size={{ xs: 12, lg: 7 }}>
          <Stack spacing={1} sx={{ height: "100%" }}>
            <WebVitalsGauges webVitals={summary?.webVitals ?? []} compact />
            {(summary?.webVitals?.length ?? 0) > 0 && (
              <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
                <CoreButton
                  component={Link}
                  href={performanceHref}
                  variant="text"
                  size="small"
                  endIconName="arrowForward"
                >
                  Explore per-route vitals &amp; diagnostics
                </CoreButton>
              </Box>
            )}
          </Stack>
        </Grid>
      </Grid>

      {/* Breakdown Cards */}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <BreakdownCard
            title="Top Pages"
            items={summary?.topPages ?? []}
            filters={filters}
            onToggleFilter={toggleFilter}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <BreakdownCard
            title="Countries"
            items={summary?.countries ?? []}
            kind="country"
            filters={filters}
            onToggleFilter={toggleFilter}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <BreakdownCard
            title="Browsers"
            items={summary?.browsers ?? []}
            kind="browser"
            filters={filters}
            onToggleFilter={toggleFilter}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <BreakdownCard
            title="Operating Systems"
            items={summary?.operatingSystems ?? []}
            kind="os"
            filters={filters}
            onToggleFilter={toggleFilter}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <BreakdownCard
            title="Devices"
            items={summary?.devices ?? []}
            kind="device"
            filters={filters}
            onToggleFilter={toggleFilter}
          />
        </Grid>
        <Grid size={{ xs: 12, md: 6, lg: 4 }}>
          <ReferrersCard
            referrers={summary?.referrers ?? []}
            utmAttribution={summary?.utmAttribution ?? []}
            filters={filters}
            onToggleFilter={toggleFilter}
          />
        </Grid>
      </Grid>

      {/* Special Events & Goals Summary */}
      <CoreSectionCard
        title="Special Events & Goals"
        subtitle="Custom product events and conversion targets"
        action={
          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
            <CoreChip
              size="small"
              variant="outlined"
              label={`${(summary?.totalCustomEvents ?? 0).toLocaleString()} triggers`}
            />
            <CoreButton
              component={Link}
              href={specialEventsHref}
              variant="outlined"
              size="small"
              endIconName="arrowForward"
            >
              Configure &amp; manage
            </CoreButton>
          </Stack>
        }
      >
        {specialOverviewRows.length === 0 ? (
          <CoreEmptyState
            title="No special events configured or received yet"
            description="Define special event IDs and icons to track product milestones and conversion goals."
            action={
              <CoreButton
                component={Link}
                href={specialEventsHref}
                variant="contained"
                size="small"
                startIconName="autoAwesome"
              >
                Configure Special Event
              </CoreButton>
            }
          />
        ) : (
          <Grid container spacing={1.5}>
            {specialOverviewRows.slice(0, 6).map((row) => {
              const isFiltered = filters.eventName === row.eventKey;
              return (
                <Grid key={row.eventKey} size={{ xs: 12, sm: 6, lg: 4 }}>
                  <Paper
                    component="button"
                    type="button"
                    variant="outlined"
                    onClick={() => toggleFilter("eventName", row.eventKey)}
                    aria-pressed={isFiltered}
                    sx={{
                      width: "100%",
                      p: 1.75,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                      textAlign: "left",
                      cursor: "pointer",
                      bgcolor: isFiltered
                        ? alpha(theme.palette.primary.main, 0.14)
                        : "background.default",
                      borderColor: isFiltered ? "primary.main" : "divider",
                      transition: "border-color 120ms ease, background-color 120ms ease",
                      "&:hover": {
                        borderColor: "primary.light",
                      },
                    }}
                  >
                    <Box sx={{ minWidth: 0, flex: 1, overflow: "hidden" }}>
                      <SpecialEventBadge
                        definition={row.definition}
                        eventName={row.eventKey}
                      />
                    </Box>
                    <Box sx={{ flexShrink: 0, textAlign: "right" }}>
                      <Typography
                        variant="body2"
                        sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                      >
                        {row.count.toLocaleString()}
                      </Typography>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}
                      >
                        {row.uniqueVisitors} visitor{row.uniqueVisitors === 1 ? "" : "s"}
                      </Typography>
                    </Box>
                  </Paper>
                </Grid>
              );
            })}
          </Grid>
        )}
      </CoreSectionCard>
    </Stack>
  );
}
