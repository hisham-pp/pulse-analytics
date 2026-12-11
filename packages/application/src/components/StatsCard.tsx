"use client";

import { ReactNode } from "react";
import { NumberFlowValue } from "@/components/NumberFlowValue";
import { AnimatedText } from "@/components/AnimatedText";
import { isValidNumber } from "@/lib/number-formatter";

export interface StatsCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  variant?: "default" | "truncate";
  iconColor?: string;
  subtitle?: ReactNode;
  size?: "small" | "medium";
  enableNumberFlow?: boolean;
}

export function StatsCard({
  label,
  value,
  icon,
  variant = "default",
  iconColor,
  subtitle,
  size = "medium",
  enableNumberFlow = true,
}: StatsCardProps) {
  const valueClass =
    variant === "truncate"
      ? "mt-2 truncate text-lg font-bold text-white"
      : size === "small"
        ? "mt-2 text-2xl font-bold tabular-nums text-white"
        : "mt-2 text-2xl font-bold tabular-nums text-white";

  const padding = size === "small" ? "p-4" : "p-5";

  // Determine if we should use number or text animation
  const isString = typeof value === "string";
  const isNumber = typeof value === "number";
  const hasNumber = isString && isValidNumber(value);

  let displayValue;

  if (enableNumberFlow && (hasNumber || isNumber)) {
    // Use NumberFlow for numeric values
    displayValue = (
      <p className={valueClass}>
        <NumberFlowValue value={value} />
      </p>
    );
  } else if (enableNumberFlow && isString) {
    // Use AnimatedText for string values (text animation)
    displayValue = (
      <p className={valueClass}>
        <AnimatedText value={value} />
      </p>
    );
  } else {
    // Plain text, no animation
    displayValue = <p className={valueClass}>{value}</p>;
  }

  return (
    <div className={`pulse-card pulse-card-interactive ${padding}`}>
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        {icon && (
          <div
            style={iconColor ? { color: iconColor } : undefined}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>
      {displayValue}
      {subtitle && (
        <p className="mt-1 text-[11px] text-slate-400">{subtitle}</p>
      )}
    </div>
  );
}
