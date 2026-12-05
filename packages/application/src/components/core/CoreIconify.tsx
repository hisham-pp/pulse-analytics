"use client";

import type { ReactNode } from "react";
import { Icon as IconifyIcon } from "@iconify/react";
import {
  Cpu,
  Globe,
  MonitorSmartphone,
} from "lucide-react";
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
  const style = { width: size, height: size };
  if (category === "os") {
    return <Cpu className="shrink-0 text-zinc-400" style={style} aria-hidden="true" />;
  }
  if (category === "device") {
    return (
      <MonitorSmartphone
        className="shrink-0 text-zinc-400"
        style={style}
        aria-hidden="true"
      />
    );
  }
  return <Globe className="shrink-0 text-zinc-400" style={style} aria-hidden="true" />;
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
  const fallbackNode = fallback ?? <DefaultFallback category={category} size={size} />;

  if (!resolvedIcon) {
    return <>{fallbackNode}</>;
  }

  return (
    <span
      title={title}
      className={`inline-flex shrink-0 items-center justify-center ${className ?? ""}`}
      style={{ width: size, height: size }}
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
    </span>
  );
}
