"use client";

import { useId, useMemo, useState } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import { alpha, useTheme } from "@mui/material/styles";
import type { BreakdownItem, FunnelStepResult, TimeRange } from "@/lib/types";
import {
  CoreAutocomplete,
  CoreButton,
  CoreChip,
  CoreCode,
  CoreIcon,
  CoreIconButton,
  CoreIconify,
  CoreSectionCard,
  CoreText,
  CoreTextField,
} from "@/components/core";
import {
  MUTED_BADGE_STYLES,
  MUTED_ICON_COLORS,
} from "@/components/theme/mutedColors";
import {
  useGetSpecialEventsQuery,
  useRunFunnelAnalysisMutation,
} from "@/store/services/analyticsApi";

interface FunnelStep {
  id: string;
  label: string;
  matchType: "path" | "event" | "click";
  value: string;
}

interface MatchTypeOption {
  value: FunnelStep["matchType"];
  label: string;
}

const MATCH_TYPE_OPTIONS: MatchTypeOption[] = [
  { value: "path", label: "Page Path" },
  { value: "event", label: "Event Name" },
  { value: "click", label: "Click Text/Selector" },
];

interface Props {
  appId: string;
  range: string;
  topPages?: BreakdownItem[];
  onRun?: (results: FunnelStepResult[]) => void;
}

export function FunnelBuilder({
  appId,
  range,
  topPages = [],
  onRun,
}: Props) {
  const theme = useTheme();
  const eventDatalistId = useId();
  const pathDatalistId = useId();
  const [steps, setSteps] = useState<FunnelStep[]>([
    { id: "step-1", label: "Landing Page", matchType: "path", value: "/" },
    {
      id: "step-2",
      label: "Explore Route",
      matchType: "path",
      value: topPages.find((p) => p.label !== "/")?.label ?? "/db/materials",
    },
  ]);
  const [results, setResults] = useState<FunnelStepResult[]>([]);
  const { data: specialEvents = [] } = useGetSpecialEventsQuery(appId, {
    skip: !appId,
  });
  const [runFunnelAnalysis, { isLoading: loading }] =
    useRunFunnelAnalysisMutation();

  const presets = useMemo(() => {
    const landing = topPages[0]?.label || "/";
    const secondPage = topPages.find((p) => p.label !== landing)?.label;
    const goalEvent = specialEvents.find((e) => e.is_goal) ?? specialEvents[0];

    const list: Array<{ name: string; steps: FunnelStep[] }> = [];
    if (secondPage) {
      list.push({
        name: `Top Navigation (${landing} → ${secondPage})`,
        steps: [
          { id: "p1-1", label: "Landing", matchType: "path", value: landing },
          { id: "p1-2", label: "Next Page", matchType: "path", value: secondPage },
        ],
      });
    }
    if (goalEvent) {
      list.push({
        name: `Goal Conversion (${landing} → ${goalEvent.name})`,
        steps: [
          { id: "p2-1", label: "Entry Page", matchType: "path", value: landing },
          {
            id: "p2-2",
            label: goalEvent.name,
            matchType: "event",
            value: goalEvent.event_key,
          },
        ],
      });
    }
    return list;
  }, [topPages, specialEvents]);

  function addStep() {
    setSteps([
      ...steps,
      {
        id: Date.now().toString(),
        label: `Step ${steps.length + 1}`,
        matchType: "path",
        value: "",
      },
    ]);
  }

  function removeStep(id: string) {
    if (steps.length > 1) {
      setSteps(steps.filter((s) => s.id !== id));
    }
  }

  function updateStep(id: string, updates: Partial<FunnelStep>) {
    setSteps(steps.map((s) => (s.id === id ? { ...s, ...updates } : s)));
  }

  async function executeFunnel(targetSteps: FunnelStep[]) {
    if (targetSteps.some((s) => !s.value.trim())) return;
    try {
      const funnelSteps = await runFunnelAnalysis({
        appId,
        range: range as TimeRange,
        steps: targetSteps.map((s) => ({
          label: s.label,
          matchType: s.matchType,
          value: s.value,
        })),
      }).unwrap();

      setResults(funnelSteps);
      onRun?.(funnelSteps);
    } catch (error) {
      console.error("Failed to run funnel analysis:", error);
    }
  }

  function applyPreset(presetSteps: FunnelStep[]) {
    setSteps(presetSteps);
    void executeFunnel(presetSteps);
  }

  const totalSessions = results[0]?.sessions || 0;

  return (
    <Stack spacing={3}>
      <CoreSectionCard
        title="Funnel Steps Configuration"
        subtitle="Sequence page paths, clicks, or special events to measure drop-off"
        action={
          <CoreButton
            type="button"
            variant="contained"
            size="small"
            startIconName="plus"
            onClick={addStep}
            disabled={steps.length >= 10}
          >
            Add Step
          </CoreButton>
        }
      >
        <Stack spacing={2}>
          {presets.length > 0 && (
            <Paper
              variant="outlined"
              sx={{
                px: 1.75,
                py: 1.25,
                bgcolor: "background.default",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 1,
              }}
            >
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <CoreIcon
                  name="autoAwesome"
                  size={14}
                  sx={{ color: MUTED_ICON_COLORS.primary }}
                />
                <CoreText variant="caption" tone="secondary" sx={{ fontWeight: 500 }}>
                  Quick Presets:
                </CoreText>
              </Stack>
              {presets.map((preset) => (
                <CoreChip
                  key={preset.name}
                  variant="outlined"
                  clickable
                  label={preset.name}
                  onClick={() => applyPreset(preset.steps)}
                />
              ))}
            </Paper>
          )}

          <Stack spacing={1.5}>
            {steps.map((step, idx) => (
              <Paper
                key={step.id}
                variant="outlined"
                sx={{ p: 2, bgcolor: "background.default" }}
              >
                <Stack direction="row" spacing={1.75} sx={{ alignItems: "flex-start" }}>
                  <Box
                    sx={{
                      width: 30,
                      height: 30,
                      borderRadius: "50%",
                      bgcolor: MUTED_BADGE_STYLES.primary.bgcolor,
                      border: "1px solid",
                      borderColor: MUTED_BADGE_STYLES.primary.borderColor,
                      color: MUTED_BADGE_STYLES.primary.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "0.75rem",
                      fontWeight: 700,
                      flexShrink: 0,
                      mt: 0.25,
                    }}
                  >
                    {idx + 1}
                  </Box>

                  <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
                    <CoreTextField
                      id={`funnel-step-label-${step.id}`}
                      name={`stepLabel_${idx + 1}`}
                      label={`Step ${idx + 1} Label`}
                      fullWidth
                      value={step.label}
                      onChange={(e) => updateStep(step.id, { label: e.target.value })}
                      placeholder="Step label"
                    />

                    <Box
                      sx={{
                        display: "grid",
                        gap: 1.5,
                        gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
                      }}
                    >
                      <CoreAutocomplete
                        inputId={`funnel-match-type-${step.id}`}
                        inputName={`stepMatchType_${idx + 1}`}
                        ariaLabel={`Step ${idx + 1} match type`}
                        value={
                          MATCH_TYPE_OPTIONS.find(
                            (opt) => opt.value === step.matchType,
                          ) || MATCH_TYPE_OPTIONS[0]
                        }
                        onChange={(_, newValue) => {
                          if (newValue) {
                            updateStep(step.id, {
                              matchType: newValue.value,
                            });
                          }
                        }}
                        options={MATCH_TYPE_OPTIONS}
                        getOptionLabel={(option) =>
                          typeof option === "string" ? option : option.label
                        }
                        isOptionEqualToValue={(option, val) =>
                          option.value === val.value
                        }
                        disableClearable
                        placeholder="Match type"
                      />

                      <CoreTextField
                        id={`funnel-step-value-${step.id}`}
                        name={`stepValue_${idx + 1}`}
                        aria-label={`Step ${idx + 1} target value`}
                        fullWidth
                        value={step.value}
                        onChange={(e) =>
                          updateStep(step.id, { value: e.target.value })
                        }
                        placeholder={
                          step.matchType === "path"
                            ? "/page-path"
                            : step.matchType === "event"
                              ? "event_name (e.g. image_scanning)"
                              : "button text"
                        }
                        slotProps={{
                          htmlInput: {
                            list:
                              step.matchType === "event"
                                ? eventDatalistId
                                : step.matchType === "path"
                                  ? pathDatalistId
                                  : undefined,
                          },
                        }}
                      />
                    </Box>

                    {step.matchType === "event" && specialEvents.length > 0 && (
                      <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: "wrap" }}>
                        {specialEvents.slice(0, 6).map((ev) => (
                          <CoreChip
                            key={ev.id}
                            variant="outlined"
                            clickable
                            color={step.value === ev.event_key ? "primary" : "default"}
                            icon={<CoreIconify icon={ev.icon} color={ev.color} size={12} />}
                            label={ev.name}
                            onClick={() =>
                              updateStep(step.id, {
                                value: ev.event_key,
                                label:
                                  step.label.startsWith("Step ") ||
                                  !step.label.trim()
                                    ? ev.name
                                    : step.label,
                              })
                            }
                          />
                        ))}
                      </Stack>
                    )}
                  </Stack>

                  {steps.length > 1 && (
                    <CoreIconButton
                      icon="trash"
                      size="small"
                      aria-label={`Remove step ${idx + 1}`}
                      onClick={() => removeStep(step.id)}
                      sx={{
                        "&:hover": { color: "error.light" },
                      }}
                    />
                  )}
                </Stack>
              </Paper>
            ))}
          </Stack>

          <datalist id={eventDatalistId}>
            {specialEvents.map((ev) => (
              <option key={ev.id} value={ev.event_key}>
                {ev.name}
              </option>
            ))}
          </datalist>

          <datalist id={pathDatalistId}>
            {topPages.map((p) => (
              <option key={p.label} value={p.label} />
            ))}
          </datalist>

          <CoreButton
            type="button"
            variant="contained"
            size="large"
            fullWidth
            startIconName="play"
            onClick={() => void executeFunnel(steps)}
            disabled={loading || steps.some((s) => !s.value.trim())}
          >
            {loading ? "Running Funnel Analysis..." : "Run Funnel Analysis"}
          </CoreButton>
        </Stack>
      </CoreSectionCard>

      {results.length > 0 && (
        <CoreSectionCard
          title="Conversion Funnel Visualization"
          subtitle="Proportional session retention and step-to-step drop-off"
          action={
            <CoreChip
              variant="outlined"
              color="success"
              label={`Overall: ${results[results.length - 1]?.conversionPct.toFixed(1)}%`}
            />
          }
        >
          <Stack spacing={3}>
            <Stack spacing={2}>
              {results.map((result, idx) => {
                const widthPct =
                  totalSessions > 0
                    ? Math.max(6, (result.sessions / totalSessions) * 100)
                    : 6;

                return (
                  <Stack key={idx} spacing={0.75}>
                    <Stack
                      direction="row"
                      spacing={1}
                      useFlexGap
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                      }}
                    >
                      <Stack direction="row" spacing={1} useFlexGap sx={{ alignItems: "center", flexWrap: "wrap" }}>
                        <Box
                          sx={{
                            width: 20,
                            height: 20,
                            borderRadius: "50%",
                            bgcolor: MUTED_BADGE_STYLES.primary.filledBgcolor,
                            border: "1px solid",
                            borderColor: MUTED_BADGE_STYLES.primary.borderColor,
                            color: MUTED_BADGE_STYLES.primary.color,
                            fontSize: "0.6875rem",
                            fontWeight: 700,
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {result.step}
                        </Box>
                        <CoreText variant="caption" sx={{ fontWeight: 600 }}>
                          {result.label}
                        </CoreText>
                        <CoreCode tone="accent">{result.value}</CoreCode>
                        {idx > 0 && result.dropOffPct > 0 && (
                          <CoreChip
                            size="small"
                            variant="outlined"
                            color="error"
                            icon={<CoreIcon name="trendingDown" size="inherit" />}
                            label={`-${result.dropOffPct}% drop-off`}
                          />
                        )}
                      </Stack>
                      {result.avgStepSeconds > 0 && (
                        <CoreText variant="caption" tone="secondary" tabular>
                          avg {result.avgStepSeconds}s from previous
                        </CoreText>
                      )}
                    </Stack>

                    <Paper
                      variant="outlined"
                      sx={{
                        position: "relative",
                        overflow: "clip",
                        height: 52,
                        bgcolor: "background.default",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        px: 2,
                      }}
                    >
                      <Box
                        aria-hidden="true"
                        sx={{
                          position: "absolute",
                          inset: "0 auto 0 0",
                          width: `${widthPct}%`,
                          bgcolor: alpha(theme.palette.primary.main, 0.24),
                          pointerEvents: "none",
                          transition: "width 250ms ease",
                        }}
                      />
                      <Stack direction="row" spacing={1} sx={{ position: "relative", alignItems: "baseline" }}>
                        <CoreText variant="h6" tabular sx={{ fontWeight: 700 }}>
                          {result.sessions.toLocaleString()}
                        </CoreText>
                        <CoreText variant="caption" tone="secondary">
                          sessions
                        </CoreText>
                      </Stack>
                      <Stack direction="row" spacing={1} sx={{ position: "relative", alignItems: "baseline" }}>
                        <CoreText variant="h6" tabular sx={{ fontWeight: 700 }}>
                          {result.conversionPct.toFixed(1)}%
                        </CoreText>
                        <CoreText variant="caption" tone="secondary">
                          retained
                        </CoreText>
                      </Stack>
                    </Paper>
                  </Stack>
                );
              })}
            </Stack>

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                bgcolor: "background.default",
                display: "grid",
                gap: 2,
                gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" },
              }}
            >
              <Box>
                <CoreText variant="caption" tone="secondary">
                  Started
                </CoreText>
                <CoreText variant="h6" tabular sx={{ mt: 0.25, fontWeight: 700 }}>
                  {totalSessions.toLocaleString()}
                </CoreText>
              </Box>
              <Box>
                <CoreText variant="caption" tone="secondary">
                  Completed
                </CoreText>
                <CoreText variant="h6" tabular sx={{ mt: 0.25, fontWeight: 700 }}>
                  {(results[results.length - 1]?.sessions || 0).toLocaleString()}
                </CoreText>
              </Box>
              <Box>
                <CoreText variant="caption" tone="secondary">
                  Overall Conversion
                </CoreText>
                <CoreText variant="h6" tone="success" tabular sx={{ mt: 0.25, fontWeight: 700 }}>
                  {results[results.length - 1]?.conversionPct.toFixed(1) || 0}%
                </CoreText>
              </Box>
            </Paper>
          </Stack>
        </CoreSectionCard>
      )}
    </Stack>
  );
}
