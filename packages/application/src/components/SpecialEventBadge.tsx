"use client";

import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { CoreIcon } from "@/components/core/CoreIcon";
import { CoreIconify } from "@/components/core/CoreIconify";
import { CoreChip } from "@/components/core/CoreFeedback";
import {
  DEFAULT_SPECIAL_EVENT_COLOR,
  DEFAULT_SPECIAL_EVENT_ICON,
} from "@/lib/special-events";
import type { SpecialEventDefinition } from "@/lib/types";

export function buildSpecialEventMap(
  events: SpecialEventDefinition[] | undefined,
): Map<string, SpecialEventDefinition> {
  const map = new Map<string, SpecialEventDefinition>();
  if (!events) return map;
  for (const ev of events) {
    map.set(ev.event_key, ev);
  }
  return map;
}

export function SpecialEventIconBox({
  icon,
  color,
  size = 18,
  boxSize = 36,
}: {
  icon?: string | null;
  color?: string | null;
  size?: number;
  boxSize?: number;
}) {
  const resolvedColor = color || DEFAULT_SPECIAL_EVENT_COLOR;
  const resolvedIcon = icon || DEFAULT_SPECIAL_EVENT_ICON;

  return (
    <Box
      component="span"
      aria-hidden="true"
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: boxSize,
        height: boxSize,
        borderRadius: 1,
        bgcolor: alpha(resolvedColor, 0.12),
        border: `1px solid ${alpha(resolvedColor, 0.3)}`,
        color: resolvedColor,
      }}
    >
      <CoreIconify icon={resolvedIcon} color={resolvedColor} size={size} />
    </Box>
  );
}

export function SpecialEventBadge({
  definition,
  eventName,
  showKey = true,
  compact = false,
}: {
  definition?: SpecialEventDefinition | null;
  eventName: string;
  showKey?: boolean;
  compact?: boolean;
}) {
  if (!definition) {
    return (
      <Stack
        direction="row"
        spacing={1}
        sx={{ alignItems: "center", minWidth: 0, display: "inline-flex" }}
      >
        <SpecialEventIconBox
          icon={DEFAULT_SPECIAL_EVENT_ICON}
          color="#f59e0b"
          size={compact ? 14 : 16}
          boxSize={compact ? 24 : 32}
        />
        <Typography
          component="span"
          variant="caption"
          noWrap
          sx={{
            fontFamily: "ui-monospace, monospace",
            color: "warning.light",
          }}
        >
          {eventName}
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack
      direction="row"
      spacing={1.25}
      sx={{ alignItems: "center", minWidth: 0, display: "inline-flex" }}
    >
      <SpecialEventIconBox
        icon={definition.icon}
        color={definition.color}
        size={compact ? 14 : 18}
        boxSize={compact ? 24 : 36}
      />
      <Box component="span" sx={{ minWidth: 0 }}>
        <Stack
          direction="row"
          spacing={0.75}
          sx={{ alignItems: "center", minWidth: 0 }}
        >
          <Typography
            component="span"
            variant="body2"
            noWrap
            sx={{ fontWeight: 500, color: "text.primary" }}
          >
            {definition.name}
          </Typography>
          {definition.is_goal && (
            <CoreChip
              size="small"
              color="success"
              variant="outlined"
              icon={<CoreIcon name="target" size="inherit" />}
              label="Goal"
              title="Conversion Goal"
              sx={{ height: 22, fontSize: "0.6875rem" }}
            />
          )}
        </Stack>
        {showKey && (
          <Typography
            component="code"
            variant="caption"
            noWrap
            sx={{
              display: "block",
              fontFamily: "ui-monospace, monospace",
              color: "text.secondary",
              fontSize: "0.7rem",
            }}
          >
            {definition.event_key}
          </Typography>
        )}
      </Box>
    </Stack>
  );
}
