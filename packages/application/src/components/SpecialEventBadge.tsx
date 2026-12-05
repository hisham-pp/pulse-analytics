"use client";

import { Target } from "lucide-react";
import { CoreIconify } from "@/components/core/CoreIconify";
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
  boxSizeClass = "h-9 w-9",
}: {
  icon?: string | null;
  color?: string | null;
  size?: number;
  boxSizeClass?: string;
}) {
  const resolvedColor = color || DEFAULT_SPECIAL_EVENT_COLOR;
  const resolvedIcon = icon || DEFAULT_SPECIAL_EVENT_ICON;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-lg border ${boxSizeClass}`}
      style={{
        backgroundColor: `${resolvedColor}1f`,
        borderColor: `${resolvedColor}45`,
        color: resolvedColor,
      }}
      aria-hidden="true"
    >
      <CoreIconify icon={resolvedIcon} color={resolvedColor} size={size} />
    </span>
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
      <span className="inline-flex min-w-0 items-center gap-2">
        <SpecialEventIconBox
          icon={DEFAULT_SPECIAL_EVENT_ICON}
          color="#f59e0b"
          size={compact ? 14 : 16}
          boxSizeClass={compact ? "h-6 w-6" : "h-8 w-8"}
        />
        <span className="truncate font-mono text-xs text-amber-300">
          {eventName}
        </span>
      </span>
    );
  }

  return (
    <span className="inline-flex min-w-0 items-center gap-2.5">
      <SpecialEventIconBox
        icon={definition.icon}
        color={definition.color}
        size={compact ? 14 : 18}
        boxSizeClass={compact ? "h-6 w-6" : "h-9 w-9"}
      />
      <span className="min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium text-zinc-100">
            {definition.name}
          </span>
          {definition.is_goal && (
            <span
              className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30"
              title="Conversion Goal"
            >
              <Target className="h-2.5 w-2.5" aria-hidden="true" />
              Goal
            </span>
          )}
        </span>
        {showKey && (
          <code className="block truncate font-mono text-[11px] text-zinc-400">
            {definition.event_key}
          </code>
        )}
      </span>
    </span>
  );
}
