"use client";

import type { ReactNode } from "react";
import Alert, { type AlertProps } from "@mui/material/Alert";
import Badge, { type BadgeProps } from "@mui/material/Badge";
import Box from "@mui/material/Box";
import Chip, { type ChipProps } from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import LinearProgress from "@mui/material/LinearProgress";
import Skeleton from "@mui/material/Skeleton";
import Tooltip, { type TooltipProps } from "@mui/material/Tooltip";
import { MUTED_ICON_COLORS } from "../theme/mutedColors";
import { CoreIcon } from "./CoreIcon";

export type CoreChipProps = ChipProps;
export function CoreChip({ size = "small", ...rest }: CoreChipProps) {
  return <Chip size={size} {...rest} />;
}

export type CoreBadgeProps = BadgeProps;
export function CoreBadge(props: CoreBadgeProps) {
  return <Badge {...props} />;
}

export type CoreAlertProps = AlertProps;
export function CoreAlert({ children, ...rest }: CoreAlertProps) {
  return <Alert {...rest}>{children}</Alert>;
}

export function CoreProgressBar({
  value,
  color = "primary",
  height = 6,
}: {
  value: number;
  color?: "primary" | "secondary" | "success" | "warning" | "error" | "info";
  height?: number;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <LinearProgress
      variant="determinate"
      value={clamped}
      color={color}
      sx={{
        height,
        borderRadius: height,
        bgcolor: "rgba(255, 255, 255, 0.08)",
      }}
    />
  );
}

export function CoreSpinner({ size = 20 }: { size?: number }) {
  return <CircularProgress size={size} />;
}

export function CoreTooltip({
  title,
  children,
}: {
  title: TooltipProps["title"];
  children: TooltipProps["children"];
}) {
  return (
    <Tooltip title={title} arrow>
      {children}
    </Tooltip>
  );
}

export function CoreSkeleton({
  height = 24,
  width = "100%",
}: {
  height?: number;
  width?: number | string;
}) {
  return (
    <Skeleton
      variant="rounded"
      height={height}
      width={width}
      sx={{ bgcolor: "rgba(255, 255, 255, 0.08)" }}
    />
  );
}

export function CoreLiveIndicator({
  active,
  label,
}: {
  active: boolean;
  label?: string;
}) {
  return (
    <Chip
      size="small"
      variant="outlined"
      color={active ? "success" : "default"}
      icon={<CoreIcon name={active ? "checkCircle" : "sync"} size="inherit" />}
      label={label ?? (active ? "Active" : "Idle")}
    />
  );
}

export function CoreEmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <Box
      sx={{
        py: 5,
        px: 2,
        textAlign: "center",
        color: "text.secondary",
      }}
    >
      {icon ? (
        <Box sx={{ mb: 1.5, color: MUTED_ICON_COLORS.primary }}>{icon}</Box>
      ) : null}
      <Box sx={{ fontSize: "0.9375rem", fontWeight: 600, color: "text.primary" }}>
        {title}
      </Box>
      {description ? (
        <Box sx={{ mt: 0.75, fontSize: "0.8125rem", maxWidth: 440, mx: "auto" }}>
          {description}
        </Box>
      ) : null}
      {action ? <Box sx={{ mt: 2 }}>{action}</Box> : null}
    </Box>
  );
}
