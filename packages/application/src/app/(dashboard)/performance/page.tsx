"use client";

import CardContent from "@mui/material/CardContent";
import Grid from "@mui/material/Grid";
import Stack from "@mui/material/Stack";
import { useTheme } from "@mui/material/styles";
import { Gauge, Clock, FileText, AlertCircle, CheckCircle } from "lucide-react";
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import {
  FormsAndErrorsPanel,
  RouteWebVitalsChart,
  WebVitalsGauges,
} from "@/components/charts/WebVitalsPanel";
import { ScrollDepthChart } from "@/components/charts/CohortAndScrollCharts";
import { CoreCard } from "@/components/core/CoreCard";
import { CoreEmptyState, CoreSpinner } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";
import { StatsCard } from "@/components/StatsCard";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

export default function PerformancePage() {
  const theme = useTheme();
  const { data: summary, isLoading: loading } = useDashboardSummary(15000);

  if (!summary) {
    return (
      <CoreCard>
        <CardContent>
          <CoreEmptyState
            icon={
              loading ? (
                <CoreSpinner size={28} />
              ) : (
                <CoreIcon name="speed" size={32} />
              )
            }
            title={
              loading
                ? "Loading Web Vitals & health metrics..."
                : "No performance data available"
            }
            description={
              loading
                ? "Collecting Core Web Vitals, form completion, and runtime error telemetry."
                : "Select an application or adjust your time range to inspect Web Vitals."
            }
          />
        </CardContent>
      </CoreCard>
    );
  }

  const goodVitalsCount = summary.webVitals.filter(
    (v) => v.rating === "good",
  ).length;
  const totalForms = summary.forms.length;
  const avgFormCompletion =
    totalForms > 0
      ? (
          summary.forms.reduce((s, f) => s + f.completionRate, 0) / totalForms
        ).toFixed(1)
      : "—";

  return (
    <Stack spacing={3}>
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Vitals Passing Good"
            value={`${goodVitalsCount} / ${summary.webVitals.length || 4}`}
            subtitle="Core Web Vitals p75 thresholds"
            icon={<Gauge className="h-4 w-4" />}
            iconColor={
              goodVitalsCount === (summary.webVitals.length || 4)
                ? MUTED_ICON_COLORS.success
                : MUTED_ICON_COLORS.indigo
            }
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Active Engagement Avg"
            value={formatDuration(summary.avgActiveMs)}
            subtitle={`Total dwell: ${formatDuration(summary.avgDurationMs)}`}
            icon={<Clock className="h-4 w-4" />}
            iconColor={MUTED_ICON_COLORS.secondary}
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Form Completion Rate"
            value={avgFormCompletion === "—" ? "—" : `${avgFormCompletion}%`}
            subtitle={`Across ${totalForms} tracked form${totalForms === 1 ? "" : "s"}`}
            icon={<FileText className="h-4 w-4" />}
            iconColor={MUTED_ICON_COLORS.warning}
            size="small"
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, lg: 3 }}>
          <StatsCard
            label="Captured JS Errors"
            value={summary.errorCount}
            subtitle={`${summary.errors.length} distinct error signature${summary.errors.length === 1 ? "" : "s"}`}
            icon={
              summary.errorCount > 0 ? (
                <AlertCircle className="h-4 w-4" />
              ) : (
                <CheckCircle className="h-4 w-4" />
              )
            }
            iconColor={
              summary.errorCount > 0 ? MUTED_ICON_COLORS.error : MUTED_ICON_COLORS.success
            }
            size="small"
          />
        </Grid>
      </Grid>

      <WebVitalsGauges webVitals={summary.webVitals || []} />
      <RouteWebVitalsChart routeWebVitals={summary.routeWebVitals || []} />
      <ScrollDepthChart scrollByPage={summary.scrollByPage || []} />
      <FormsAndErrorsPanel
        forms={summary.forms || []}
        errors={summary.errors || []}
      />
    </Stack>
  );
}
