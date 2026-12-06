"use client";

import type { ReactNode } from "react";
import { Icon as IconifyIcon } from "@iconify/react";
import Box from "@mui/material/Box";
import { CoreIcon } from "./CoreIcon";
import {
  resolveMappedIcon,
  type IconCategory,
  type IconMappingEntry,
} from "./iconMappings";

export interface CoreIconifyProps {
  /** Direct Iconify icon identifier, e.g. "logos:chrome" or "circle-flags:us" */
  icon?: string;
  /** Semantic category used to look up an icon via iconMappings */
  category?: IconCategory;
  /** Value to resolve within the given category (e.g. "Mobile Chrome", "US") */
  value?: string | null;
  /** Pixel width and height of the icon */
  size?: number;
  /** Optional CSS color override (applies to monotone Iconify sets) */
  color?: string;
  className?: string;
  fallback?: ReactNode;
  title?: string;
}

function DefaultFallback({
  category,
  size,
}: {
  category?: IconCategory;
  size: number;
}) {
  if (category === "os") {
    return <CoreIcon name="memory" size={size} color="action" />;
  }
  if (category === "device") {
    return <CoreIcon name="devices" size={size} color="action" />;
  }
  return <CoreIcon name="globe" size={size} color="action" />;
}

export function CoreIconify({
  icon,
  category,
  value,
  size = 16,
  color,
  className,
  fallback,
  title,
}: CoreIconifyProps) {
  const mapped: IconMappingEntry | null = icon
    ? { icon, color }
    : category
      ? resolveMappedIcon(category, value)
      : null;

  const resolvedIcon = mapped?.icon;
  const resolvedColor = color ?? mapped?.color;
  const fallbackNode = fallback ?? (
    <DefaultFallback category={category} size={size} />
  );

  if (!resolvedIcon) {
    return <>{fallbackNode}</>;
  }

  return (
    <Box
      component="span"
      title={title}
      className={className}
      sx={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        flexShrink: 0,
      }}
      aria-hidden="true"
    >
      <IconifyIcon
        icon={resolvedIcon}
        width={size}
        height={size}
        color={resolvedColor}
        ssr
        fallback={fallbackNode}
      />
    </Box>
  );
}
