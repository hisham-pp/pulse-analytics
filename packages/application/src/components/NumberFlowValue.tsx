"use client";

import { useMemo } from "react";
import NumberFlow from "@number-flow/react";
import {
  formatNumberForFlow,
  isValidNumber,
  type FormattedNumber,
} from "@/lib/number-formatter";

export interface NumberFlowValueProps {
  value: string | number;
  fallback?: React.ReactNode;
  format?: "default" | "compact";
  debug?: boolean;
}

/**
 * Component that displays numbers with animated transitions using NumberFlow.
 * Automatically extracts numeric values from strings with symbols (e.g., "42%", "$1,234").
 * Falls back to plain text if no valid number is found.
 *
 * @example
 * <NumberFlowValue value={42} /> // Shows: 42
 * <NumberFlowValue value="42%" /> // Shows: 42% (animated)
 * <NumberFlowValue value="$1,234.56" /> // Shows: $1,234.56 (animated)
 * <NumberFlowValue value="-15.5%" /> // Shows: -15.5% (animated)
 * <NumberFlowValue value="invalid" fallback="—" /> // Shows: —
 */
export function NumberFlowValue({
  value,
  fallback = "—",
  format = "default",
  debug = false,
}: NumberFlowValueProps) {
  const formatted = useMemo(() => {
    const result = formatNumberForFlow(value);
    if (debug) {
      console.log(`[NumberFlowValue] value="${value}"`, result);
    }
    return result;
  }, [value, debug]);

  // If no valid number found, show fallback
  if (!formatted) {
    return <>{fallback}</>;
  }

  const { value: numValue, prefix, suffix } = formatted;

  return (
    <>
      {prefix && <span>{prefix}</span>}
      <NumberFlow
        value={numValue}
        format={format === "compact" ? { notation: "compact" } : {}}
        willChange
      />
      {suffix && <span>{suffix}</span>}
    </>
  );
}

/**
 * Hook to check if a value is valid for NumberFlow
 */
export function useIsValidNumber(value: string | number): boolean {
  return useMemo(() => isValidNumber(value), [value]);
}
