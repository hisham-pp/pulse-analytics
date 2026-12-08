"use client";

import { useMemo } from "react";
import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { CoreIcon, type CoreIconName } from "@/components/core/CoreIcon";
import { CoreIconify } from "@/components/core/CoreIconify";
import {
  CoreAlert,
  CoreChip,
  CoreEmptyState,
  CoreProgressBar,
  CoreSpinner,
} from "@/components/core/CoreFeedback";
import { CoreDrawer } from "@/components/core/CoreOverlay";
import { CoreCode } from "@/components/core/CoreTypography";
import { MUTED_ICON_COLORS } from "@/components/theme/mutedColors";
import { buildSpecialEventMap } from "@/components/SpecialEventBadge";
import type { SpecialEventDefinition } from "@/lib/types";
import {
  useGetJourneyTimelineQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

interface TimelineEvent {
  id: string;
  eventType: string;
  eventName?: string;
  path: string;
  title?: string;
  createdAt: string;
  durationMs?: number;
  activeMs?: number;
  scrollDepth?: number;
  clickText?: string;
  clickSelector?: string;
  clickX?: number;
  clickY?: number;
  errorMessage?: string;
  errorStack?: string;
  formId?: string;
  metricName?: string;
  metricValue?: number;
  metricRating?: string;
  props?: Record<string, unknown>;
}

interface Props {
  visitorId: string | null;
  sessionId: string | null;
  appId: string;
  onClose: () => void;
}

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

function formatTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getEventIconName(eventType: string): CoreIconName {
  switch (eventType) {
    case "pageview":
      return "eye";
    case "click":
    case "rage_click":
    case "dead_click":
      return "click";
    case "scroll":
      return "scroll";
    case "custom":
      return "autoAwesome";
    case "form_submit":
    case "form_abandon":
      return "form";
    case "outbound":
      return "outbound";
    case "download":
      return "download";
    case "error":
      return "error";
    case "web_vital":
      return "speed";
    default:
      return "clock";
  }
}

function EventIcon({
  eventType,
  specialDef,
}: {
  eventType: string;
  specialDef?: SpecialEventDefinition;
}) {
  if (specialDef) {
    return (
      <CoreIconify
        icon={specialDef.icon}
        color={specialDef.color}
        size={16}
      />
    );
  }
  const iconColor =
    eventType === "error"
      ? MUTED_ICON_COLORS.error
      : eventType === "pageview"
        ? MUTED_ICON_COLORS.info
        : eventType === "custom"
          ? MUTED_ICON_COLORS.warning
          : MUTED_ICON_COLORS.primary;

  return (
    <CoreIcon
      name={getEventIconName(eventType)}
      size={16}
      sx={{ color: iconColor }}
    />
  );
}

export function SessionTimelineDrawer({
  visitorId,
  sessionId,
  appId,
  onClose,
}: Props) {
  const isOpen = Boolean(visitorId || sessionId);
  const { data, isLoading, isFetching } = useGetJourneyTimelineQuery(
    {
      appId,
      identity: visitorId,
      sessionId,
    },
    {
      skip: !isOpen || !appId,
      pollingInterval: 5000,
      skipPollingIfUnfocused: true,
    },
  );

  const { data: specialEvents = [] } = useGetSpecialEventsQuery(appId, {
    skip: !isOpen || !appId,
  });

  const specialEventMap = useMemo(
    () => buildSpecialEventMap(specialEvents),
    [specialEvents],
  );

  const events = useMemo<TimelineEvent[]>(() => {
    if (!data?.sessions || !Array.isArray(data.sessions)) return [];

    const allEvents: TimelineEvent[] = [];
    for (const session of data.sessions) {
      if (sessionId && session.session_id !== sessionId) continue;
      if (session.events && Array.isArray(session.events)) {
        for (const ev of session.events) {
          allEvents.push({
            id: String(ev.id),
            eventType: ev.event_type,
            eventName: ev.event_name ?? undefined,
            path: ev.path,
            title: ev.title ?? undefined,
            createdAt: ev.created_at,
            durationMs: ev.duration_ms ?? undefined,
            activeMs: ev.active_ms ?? undefined,
            scrollDepth: ev.scroll_depth ?? undefined,
            clickText: ev.click_text ?? undefined,
            clickSelector: ev.click_selector ?? undefined,
            clickX: ev.click_x ?? undefined,
            clickY: ev.click_y ?? undefined,
            errorMessage: ev.error_message ?? undefined,
            errorStack: ev.error_stack ?? undefined,
            formId: ev.form_id ?? undefined,
            metricName: ev.metric_name ?? undefined,
            metricValue: ev.metric_value ?? undefined,
            metricRating: ev.metric_rating ?? undefined,
            props: ev.props,
          });
        }
      }
    }
    return allEvents;
  }, [data, sessionId]);

  const subtitle = sessionId
    ? `Session: ${sessionId}`
    : visitorId
      ? `Visitor: ${visitorId}`
      : undefined;

  return (
    <CoreDrawer
      open={isOpen}
      onClose={onClose}
      title="User Journey Timeline"
      subtitle={subtitle}
      width={620}
      headerAction={
        isFetching && !isLoading ? (
          <CoreChip
            size="small"
            variant="outlined"
            color="info"
            icon={<CoreIcon name="sync" size="inherit" />}
            label="Syncing"
          />
        ) : undefined
      }
    >
      {isLoading ? (
        <Box sx={{ display: "flex", justifyContent: "center", py: 8 }}>
          <CoreSpinner size={28} />
        </Box>
      ) : events.length === 0 ? (
        <CoreEmptyState
          title="No events found for this session"
          description="Events will appear here as telemetry arrives."
        />
      ) : (
        <Stack spacing={1.5}>
          {events.map((event) => {
            const specialDef =
              event.eventType === "custom" && event.eventName
                ? specialEventMap.get(event.eventName)
                : undefined;
            const propEntries =
              event.eventType === "custom" && event.props
                ? Object.entries(event.props)
                : [];

            const eventTitle =
              event.eventType === "pageview"
                ? "Page View"
                : event.eventType === "rage_click"
                  ? "Rage Click"
                  : event.eventType === "dead_click"
                    ? "Dead Click"
                    : event.eventType === "form_submit"
                      ? "Form Submit"
                      : event.eventType === "form_abandon"
                        ? "Form Abandoned"
                        : event.eventType === "web_vital"
                          ? event.metricName?.toUpperCase() || "Web Vital"
                          : specialDef?.name ||
                            event.eventName ||
                            event.eventType;

            return (
              <Paper key={event.id} variant="outlined" sx={{ p: 2 }}>
                <Stack
                  direction="row"
                  spacing={1.5}
                  sx={{ alignItems: "flex-start" }}
                >
                  <Box
                    sx={{
                      width: 28,
                      height: 28,
                      borderRadius: 1,
                      border: "1px solid",
                      borderColor: "divider",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      flexShrink: 0,
                      mt: 0.25,
                    }}
                  >
                    <EventIcon
                      eventType={event.eventType}
                      specialDef={specialDef}
                    />
                  </Box>

                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{
                        alignItems: "center",
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                      }}
                    >
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", flexWrap: "wrap" }}
                      >
                        <Typography variant="subtitle2">{eventTitle}</Typography>
                        {specialDef ? (
                          <CoreCode>{specialDef.event_key}</CoreCode>
                        ) : null}
                        {specialDef?.is_goal ? (
                          <CoreChip label="Goal" color="success" size="small" />
                        ) : null}
                        {event.eventType === "rage_click" ? (
                          <CoreChip label="Friction" color="error" size="small" />
                        ) : null}
                        {event.eventType === "dead_click" ? (
                          <CoreChip label="UX Issue" color="warning" size="small" />
                        ) : null}
                      </Stack>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ fontVariantNumeric: "tabular-nums" }}
                      >
                        {formatTime(event.createdAt)}
                      </Typography>
                    </Stack>

                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ alignItems: "center", mt: 1, flexWrap: "wrap" }}
                    >
                      <CoreCode>{event.path}</CoreCode>
                      {event.title ? (
                        <Typography variant="caption" color="text.secondary">
                          · {event.title}
                        </Typography>
                      ) : null}
                    </Stack>

                    {event.durationMs != null && event.durationMs > 0 ? (
                      <Stack direction="row" spacing={2} sx={{ mt: 1 }}>
                        <Typography variant="caption" color="text.secondary">
                          Duration:{" "}
                          <Box
                            component="strong"
                            sx={{ color: "text.primary" }}
                          >
                            {formatDuration(event.durationMs)}
                          </Box>
                        </Typography>
                        {event.activeMs != null ? (
                          <Typography variant="caption" color="text.secondary">
                            Active:{" "}
                            <Box
                              component="strong"
                              sx={{ color: "success.light" }}
                            >
                              {formatDuration(event.activeMs)}
                            </Box>
                          </Typography>
                        ) : null}
                      </Stack>
                    ) : null}

                    {event.scrollDepth != null && event.scrollDepth > 0 ? (
                      <Stack
                        direction="row"
                        spacing={1.5}
                        sx={{ alignItems: "center", mt: 1 }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          Scroll
                        </Typography>
                        <Box sx={{ flex: 1 }}>
                          <CoreProgressBar value={event.scrollDepth} />
                        </Box>
                        <Typography
                          variant="caption"
                          sx={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}
                        >
                          {event.scrollDepth}%
                        </Typography>
                      </Stack>
                    ) : null}

                    {event.clickText ? (
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{ display: "block", mt: 0.75 }}
                      >
                        Clicked:{" "}
                        <Box component="span" sx={{ color: "text.primary" }}>
                          &quot;{event.clickText}&quot;
                        </Box>
                      </Typography>
                    ) : null}

                    {event.clickSelector ? (
                      <Box sx={{ mt: 0.5 }}>
                        <CoreCode tone="secondary">{event.clickSelector}</CoreCode>
                      </Box>
                    ) : null}

                    {event.errorMessage ? (
                      <CoreAlert severity="error" sx={{ mt: 1 }}>
                        <Typography variant="caption" sx={{ fontWeight: 600 }}>
                          {event.errorMessage}
                        </Typography>
                        {event.errorStack ? (
                          <Box
                            component="details"
                            sx={{ mt: 0.75, fontSize: "0.75rem" }}
                          >
                            <summary style={{ cursor: "pointer" }}>
                              Stack trace
                            </summary>
                            <Box
                              component="pre"
                              sx={{
                                mt: 0.75,
                                maxHeight: 120,
                                overflow: "auto",
                                fontFamily: "ui-monospace, monospace",
                                fontSize: "0.7rem",
                              }}
                            >
                              {event.errorStack}
                            </Box>
                          </Box>
                        ) : null}
                      </CoreAlert>
                    ) : null}

                    {event.metricName && event.metricValue != null ? (
                      <Stack
                        direction="row"
                        spacing={1}
                        sx={{ alignItems: "center", mt: 1 }}
                      >
                        <Typography variant="caption" color="text.secondary">
                          {event.metricName}:
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ fontWeight: 700, fontVariantNumeric: "tabular-nums" }}
                        >
                          {event.metricValue.toFixed(2)}
                          {event.metricName === "CLS" ? "" : "ms"}
                        </Typography>
                        {event.metricRating ? (
                          <CoreChip
                            label={event.metricRating}
                            size="small"
                            color={
                              event.metricRating === "good"
                                ? "success"
                                : event.metricRating === "needs-improvement"
                                  ? "warning"
                                  : "error"
                            }
                          />
                        ) : null}
                      </Stack>
                    ) : null}

                    {propEntries.length > 0 ? (
                      <Stack
                        direction="row"
                        spacing={0.75}
                        sx={{ mt: 1, flexWrap: "wrap", gap: 0.75 }}
                      >
                        {propEntries.slice(0, 8).map(([key, val]) => (
                          <CoreChip
                            key={key}
                            size="small"
                            variant="outlined"
                            label={`${key}: ${
                              typeof val === "object"
                                ? JSON.stringify(val)
                                : String(val)
                            }`}
                          />
                        ))}
                      </Stack>
                    ) : null}
                  </Box>
                </Stack>
              </Paper>
            );
          })}
        </Stack>
      )}
    </CoreDrawer>
  );
}
