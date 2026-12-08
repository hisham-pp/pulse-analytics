"use client";

import { useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha, useTheme } from "@mui/material/styles";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  ErrorSummaryItem,
  FormSummaryItem,
  RouteWebVitalsItem,
  WebVitalSummaryItem,
} from "@/lib/types";
import { CoreToggleGroup } from "../core/CoreButton";
import { MUTED_ICON_COLORS } from "../theme/mutedColors";
import {
  CoreAlert,
  CoreChip,
  CoreEmptyState,
  CoreProgressBar,
} from "../core/CoreFeedback";
import { CoreIcon } from "../core/CoreIcon";
import { CoreCode } from "../core/CoreTypography";
import { ChartCard, ChartTooltipContent } from "./ChartCard";

const VITAL_META: Record<
  WebVitalSummaryItem["metric"],
  {
    name: string;
    unit: string;
    goodMax: number;
    poorMin: number;
    scaleMax: number;
    description: string;
  }
> = {
  LCP: {
    name: "Largest Contentful Paint",
    unit: "ms",
    goodMax: 2500,
    poorMin: 4000,
    scaleMax: 5000,
    description: "Main content render speed",
  },
  INP: {
    name: "Interaction to Next Paint",
    unit: "ms",
    goodMax: 200,
    poorMin: 500,
    scaleMax: 700,
    description: "Input responsiveness",
  },
  CLS: {
    name: "Cumulative Layout Shift",
    unit: "",
    goodMax: 0.1,
    poorMin: 0.25,
    scaleMax: 0.4,
    description: "Visual layout stability",
  },
  TTFB: {
    name: "Time to First Byte",
    unit: "ms",
    goodMax: 800,
    poorMin: 1800,
    scaleMax: 2400,
    description: "Server & edge latency",
  },
};

function RatingPill({ rating }: { rating: WebVitalSummaryItem["rating"] }) {
  if (rating === "good") {
    return (
      <CoreChip
        size="small"
        color="success"
        variant="outlined"
        icon={<CoreIcon name="checkCircle" size="inherit" />}
        label="Good"
      />
    );
  }
  if (rating === "needs-improvement") {
    return (
      <CoreChip
        size="small"
        color="warning"
        variant="outlined"
        icon={<CoreIcon name="warning" size="inherit" />}
        label="Needs Work"
      />
    );
  }
  return (
    <CoreChip
      size="small"
      color="error"
      variant="outlined"
      icon={<CoreIcon name="error" size="inherit" />}
      label="Poor"
    />
  );
}

export function WebVitalsGauges({
  webVitals,
  compact = false,
}: {
  webVitals: WebVitalSummaryItem[];
  compact?: boolean;
}) {
  const theme = useTheme();
  const ordered = useMemo(() => {
    const map = new Map(webVitals.map((v) => [v.metric, v]));
    return (["LCP", "INP", "CLS", "TTFB"] as const).map((metric) => ({
      metric,
      item: map.get(metric) ?? null,
      meta: VITAL_META[metric],
    }));
  }, [webVitals]);

  const hasAny = webVitals.length > 0;

  return (
    <ChartCard
      title="Core Web Vitals (p75)"
      subtitle="Real-user 75th percentile thresholds across page loads"
      icon={<CoreIcon name="speed" size="small" />}
      iconColor={theme.palette.success.main}
    >
      {!hasAny ? (
        <CoreEmptyState title="No Web Vitals samples captured yet" />
      ) : (
        <Grid container spacing={1.5}>
          {ordered.map(({ metric, item, meta }) => {
            const val = item?.p75 ?? 0;
            const markerPct = item
              ? Math.min(98, Math.max(2, (val / meta.scaleMax) * 100))
              : 0;
            const goodStop = (meta.goodMax / meta.scaleMax) * 100;
            const poorStart = (meta.poorMin / meta.scaleMax) * 100;

            return (
              <Grid
                key={metric}
                size={{ xs: 12, sm: 6, lg: compact ? 6 : 3 }}
              >
                <Paper
                  variant="outlined"
                  sx={{ p: 2, height: "100%", bgcolor: "background.default" }}
                >
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ alignItems: "flex-start", justifyContent: "space-between" }}
                  >
                    <Box>
                      <Typography variant="subtitle2">{metric}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {meta.description}
                      </Typography>
                    </Box>
                    {item ? (
                      <RatingPill rating={item.rating} />
                    ) : (
                      <Typography variant="caption" color="text.secondary">
                        No data
                      </Typography>
                    )}
                  </Stack>

                  <Stack
                    direction="row"
                    sx={{
                      mt: 2,
                      alignItems: "baseline",
                      justifyContent: "space-between",
                    }}
                  >
                    <Typography
                      variant="h5"
                      sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                    >
                      {item
                        ? metric === "CLS"
                          ? item.p75.toFixed(3)
                          : item.p75.toLocaleString()
                        : "—"}
                      {item && meta.unit ? (
                        <Box
                          component="span"
                          sx={{
                            ml: 0.5,
                            fontSize: "0.75rem",
                            fontWeight: 500,
                            color: "text.secondary",
                          }}
                        >
                          {meta.unit}
                        </Box>
                      ) : null}
                    </Typography>
                    {item && (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {item.samples} samples
                      </Typography>
                    )}
                  </Stack>

                  <Box
                    sx={{
                      position: "relative",
                      mt: 2,
                      height: 8,
                      width: "100%",
                      borderRadius: 4,
                      bgcolor: "rgba(255, 255, 255, 0.08)",
                    }}
                  >
                    <Box
                      sx={{
                        position: "absolute",
                        inset: "0 auto 0 0",
                        width: `${goodStop}%`,
                        borderTopLeftRadius: 4,
                        borderBottomLeftRadius: 4,
                        bgcolor: alpha(theme.palette.success.main, 0.45),
                      }}
                    />
                    <Box
                      sx={{
                        position: "absolute",
                        top: 0,
                        bottom: 0,
                        left: `${goodStop}%`,
                        width: `${poorStart - goodStop}%`,
                        bgcolor: alpha(theme.palette.warning.main, 0.4),
                      }}
                    />
                    <Box
                      sx={{
                        position: "absolute",
                        inset: "0 0 0 auto",
                        left: `${poorStart}%`,
                        borderTopRightRadius: 4,
                        borderBottomRightRadius: 4,
                        bgcolor: alpha(theme.palette.error.main, 0.45),
                      }}
                    />
                    {item && (
                      <Box
                        aria-hidden="true"
                        sx={{
                          position: "absolute",
                          top: "50%",
                          left: `${markerPct}%`,
                          width: 6,
                          height: 14,
                          transform: "translate(-50%, -50%)",
                          borderRadius: 1,
                          bgcolor: "text.primary",
                        }}
                      />
                    )}
                  </Box>

                  <Stack
                    direction="row"
                    sx={{
                      mt: 1,
                      justifyContent: "space-between",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      0
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Good ≤ {meta.goodMax}
                      {meta.unit}
                    </Typography>
                  </Stack>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      )}
    </ChartCard>
  );
}

export function RouteWebVitalsChart({
  routeWebVitals,
}: {
  routeWebVitals: RouteWebVitalsItem[];
}) {
  const theme = useTheme();
  const [metric, setMetric] = useState<"LCP" | "INP" | "TTFB" | "CLS">("LCP");
  const meta = VITAL_META[metric];

  const rows = useMemo(() => {
    return routeWebVitals
      .map((r) => ({
        path: r.path,
        value:
          metric === "LCP"
            ? r.lcpP75
            : metric === "INP"
              ? r.inpP75
              : metric === "CLS"
                ? r.clsP75
                : r.ttfbP75,
        samples: r.samples,
      }))
      .filter((r) => r.value !== null)
      .slice(0, 8);
  }, [routeWebVitals, metric]);

  return (
    <ChartCard
      title={`Route ${metric} Comparison`}
      subtitle={`75th percentile ${meta.name} per route`}
      icon={<CoreIcon name="route" size="small" />}
      iconColor={theme.palette.primary.light}
      action={
        <CoreToggleGroup
          value={metric}
          onChange={setMetric}
          ariaLabel="Web vital metric"
          options={[
            { value: "LCP", label: "LCP" },
            { value: "INP", label: "INP" },
            { value: "TTFB", label: "TTFB" },
            { value: "CLS", label: "CLS" },
          ]}
        />
      }
    >
      {rows.length === 0 ? (
        <CoreEmptyState title={`No route-level ${metric} samples recorded yet`} />
      ) : (
        <Box sx={{ height: 256, width: "100%" }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={rows}
              layout="vertical"
              margin={{ top: 6, right: 20, left: 10, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={theme.palette.divider}
                horizontal={false}
              />
              <XAxis
                type="number"
                stroke={theme.palette.text.secondary}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) =>
                  metric === "CLS" ? String(v) : `${v}ms`
                }
              />
              <YAxis
                type="category"
                dataKey="path"
                width={140}
                stroke={theme.palette.text.secondary}
                fontSize={11}
                tickLine={false}
                axisLine={false}
                tickFormatter={(val: string) =>
                  val.length > 18 ? `${val.slice(0, 17)}…` : val
                }
              />
              <Tooltip
                cursor={{ fill: "rgba(255, 255, 255, 0.04)" }}
                content={
                  <ChartTooltipContent
                    valueFormatter={(val) =>
                      metric === "CLS"
                        ? val.toFixed(3)
                        : `${val.toLocaleString()} ms`
                    }
                  />
                }
              />
              <ReferenceLine
                x={meta.goodMax}
                stroke={theme.palette.success.main}
                strokeDasharray="4 4"
                label={{
                  value: "Good",
                  fill: theme.palette.success.light,
                  fontSize: 10,
                  position: "insideTopRight",
                }}
              />
              <Bar
                dataKey="value"
                name={`${metric} p75`}
                fill={theme.palette.primary.light}
                radius={[0, 4, 4, 0]}
                barSize={16}
              />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </ChartCard>
  );
}

export function FormsAndErrorsPanel({
  forms,
  errors,
}: {
  forms: FormSummaryItem[];
  errors: ErrorSummaryItem[];
}) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, lg: 6 }}>
        <ChartCard
          title="Form Completion & Abandonment"
          subtitle="Submit vs abandon rates across tracked forms"
          icon={<CoreIcon name="form" size="small" />}
          iconColor={MUTED_ICON_COLORS.secondary}
        >
          {forms.length === 0 ? (
            <CoreEmptyState title="No form interactions captured in this range yet" />
          ) : (
            <Stack spacing={1.5}>
              {forms.map((form) => (
                <Paper
                  key={`${form.path}-${form.formId}`}
                  variant="outlined"
                  sx={{ p: 1.75, bgcolor: "background.default" }}
                >
                  <Stack
                    direction="row"
                    spacing={1.5}
                    sx={{ mb: 1.25, alignItems: "center", justifyContent: "space-between" }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="subtitle2" noWrap>
                        {form.formId}
                      </Typography>
                      <CoreCode>{form.path}</CoreCode>
                    </Box>
                    <Typography
                      variant="caption"
                      sx={{
                        flexShrink: 0,
                        fontWeight: 600,
                        color: "success.light",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {form.completionRate}% completed
                    </Typography>
                  </Stack>
                  <CoreProgressBar value={form.completionRate} color="success" height={6} />
                  <Stack
                    direction="row"
                    sx={{
                      mt: 1,
                      justifyContent: "space-between",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      {form.submits} submits
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {form.abandons} abandons
                    </Typography>
                  </Stack>
                </Paper>
              ))}
            </Stack>
          )}
        </ChartCard>
      </Grid>

      <Grid size={{ xs: 12, lg: 6 }}>
        <ChartCard
          title="Runtime & Console Errors"
          subtitle="Uncaught exceptions and client errors grouped by message"
          icon={<CoreIcon name="error" size="small" />}
          iconColor={MUTED_ICON_COLORS.error}
        >
          {errors.length === 0 ? (
            <CoreEmptyState
              icon={
                <CoreIcon
                  name="checkCircle"
                  size={28}
                  sx={{ color: MUTED_ICON_COLORS.success }}
                />
              }
              title="Zero runtime errors captured"
              description="Client exceptions will appear here with stack traces if triggered."
            />
          ) : (
            <Stack spacing={1.5} sx={{ maxHeight: 300, overflowY: "auto", pr: 0.5 }}>
              {errors.map((err, idx) => (
                <CoreAlert
                  key={`${err.path}-${err.name}-${idx}`}
                  severity="error"
                  variant="outlined"
                  sx={{ alignItems: "flex-start" }}
                >
                  <Stack spacing={0.75} sx={{ width: "100%" }}>
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: "center", justifyContent: "space-between" }}
                    >
                      <Typography variant="subtitle2" color="error.light">
                        {err.name}
                      </Typography>
                      <CoreChip
                        size="small"
                        color="error"
                        variant="outlined"
                        label={`${err.count}×`}
                      />
                    </Stack>
                    <Typography variant="caption" color="text.primary">
                      {err.message}
                    </Typography>
                    <Stack
                      direction="row"
                      spacing={1.5}
                      sx={{ alignItems: "center", justifyContent: "space-between" }}
                    >
                      <CoreCode>{err.path}</CoreCode>
                      <Typography variant="caption" color="text.secondary">
                        {err.uniqueVisitors} affected visitors
                      </Typography>
                    </Stack>
                    {err.stack && (
                      <Box component="details" sx={{ mt: 0.5 }}>
                        <Typography
                          component="summary"
                          variant="caption"
                          sx={{ cursor: "pointer", color: "error.light" }}
                        >
                          View stack trace
                        </Typography>
                        <Box
                          component="pre"
                          sx={{
                            mt: 1,
                            maxHeight: 112,
                            overflow: "auto",
                            p: 1.25,
                            borderRadius: 1,
                            bgcolor: "background.default",
                            fontFamily: "ui-monospace, monospace",
                            fontSize: "0.7rem",
                            color: "text.secondary",
                          }}
                        >
                          {err.stack}
                        </Box>
                      </Box>
                    )}
                  </Stack>
                </CoreAlert>
              ))}
            </Stack>
          )}
        </ChartCard>
      </Grid>
    </Grid>
  );
}
