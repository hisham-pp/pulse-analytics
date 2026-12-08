import { alpha } from "@mui/material/styles";

const DEFAULT_ICON_NEUTRAL = "#71717a";
const DEFAULT_BADGE_NEUTRAL = "#94a3b8";

function parseHexColor(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  if (/^[0-9a-f]{6}$/i.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  return null;
}

function mixHexColors(
  foregroundHex: string,
  neutralHex: string,
  weight: number,
): string {
  const fg = parseHexColor(foregroundHex);
  const bg = parseHexColor(neutralHex);
  if (!fg || !bg) return foregroundHex;

  const clamped = Math.max(0, Math.min(1, weight));
  const r = Math.round(fg[0] * clamped + bg[0] * (1 - clamped));
  const g = Math.round(fg[1] * clamped + bg[1] * (1 - clamped));
  const b = Math.round(fg[2] * clamped + bg[2] * (1 - clamped));

  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

/**
 * Desaturates a bright hex accent toward neutral zinc so icons sit calmly
 * on dark surfaces (matching the low-glare breakdown bars) while retaining
 * accessible contrast (>= 4.1:1 on #08080a).
 */
export function muteHexColor(hex: string, weight = 0.42): string {
  return mixHexColors(hex, DEFAULT_ICON_NEUTRAL, weight);
}

export interface MutedBadgeStyle {
  color: string;
  bgcolor: string;
  filledBgcolor: string;
  hoverBgcolor: string;
  borderColor: string;
}

/**
 * Produces soft, desaturated foreground, wash, and border colors for badges
 * and chips so status pills stay legible without glowing on dark surfaces.
 */
export function getMutedBadgeStyle(accentHex: string): MutedBadgeStyle {
  const valid = parseHexColor(accentHex) !== null;
  const safeBase = valid ? accentHex : "#71717a";

  return {
    color: mixHexColors(safeBase, DEFAULT_BADGE_NEUTRAL, 0.42),
    bgcolor: alpha(safeBase, 0.08),
    filledBgcolor: alpha(safeBase, 0.13),
    hoverBgcolor: alpha(safeBase, 0.17),
    borderColor: alpha(safeBase, 0.25),
  };
}

export const ACCENT_HEX = {
  primary: "#3b82f6",
  primaryLight: "#60a5fa",
  secondary: "#0ea5e9",
  success: "#22c55e",
  warning: "#f59e0b",
  error: "#ef4444",
  info: "#38bdf8",
  indigo: "#6366f1",
  purple: "#a855f7",
  rose: "#f43f5e",
} as const;

export const MUTED_ICON_COLORS = {
  primary: muteHexColor(ACCENT_HEX.primaryLight),
  secondary: muteHexColor(ACCENT_HEX.secondary),
  success: muteHexColor(ACCENT_HEX.success),
  warning: muteHexColor(ACCENT_HEX.warning),
  error: muteHexColor(ACCENT_HEX.error),
  info: muteHexColor(ACCENT_HEX.info),
  indigo: muteHexColor(ACCENT_HEX.indigo),
  purple: muteHexColor(ACCENT_HEX.purple),
  rose: muteHexColor(ACCENT_HEX.rose),
} as const;

export const MUTED_BADGE_STYLES = {
  primary: getMutedBadgeStyle(ACCENT_HEX.primary),
  secondary: getMutedBadgeStyle(ACCENT_HEX.secondary),
  success: getMutedBadgeStyle(ACCENT_HEX.success),
  warning: getMutedBadgeStyle(ACCENT_HEX.warning),
  error: getMutedBadgeStyle(ACCENT_HEX.error),
  info: getMutedBadgeStyle(ACCENT_HEX.info),
  indigo: getMutedBadgeStyle(ACCENT_HEX.indigo),
  purple: getMutedBadgeStyle(ACCENT_HEX.purple),
  rose: getMutedBadgeStyle(ACCENT_HEX.rose),
} as const;
