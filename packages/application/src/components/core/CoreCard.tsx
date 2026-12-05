"use client";

import type { ReactNode } from "react";
import Box from "@mui/material/Box";
import Card, { type CardProps } from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Stack from "@mui/material/Stack";
import { CoreIcon, type CoreIconName } from "./CoreIcon";
import { CoreText, type CoreTextTone } from "./CoreTypography";

export type CoreCardProps = CardProps;
export function CoreCard({ children, sx, ...rest }: CoreCardProps) {
  return (
    <Card sx={sx} {...rest}>
      {children}
    </Card>
  );
}

export function CoreSectionCard({
  title,
  subtitle,
  action,
  children,
  padding = 2.5,
  sx,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
  padding?: number;
  sx?: CardProps["sx"];
}) {
  return (
    <Card sx={{ height: "100%", ...sx }}>
      <CardContent sx={{ p: padding, "&:last-child": { pb: padding } }}>
        {(title || action) && (
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: "flex-start",
              justifyContent: "space-between",
              mb: 2,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              {title && (
                <CoreText variant="subtitle2" component="h3">
                  {title}
                </CoreText>
              )}
              {subtitle && (
                <CoreText
                  variant="caption"
                  tone="secondary"
                  sx={{ display: "block", mt: 0.25 }}
                >
                  {subtitle}
                </CoreText>
              )}
            </Box>
            {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
          </Stack>
        )}
        {children}
      </CardContent>
    </Card>
  );
}

export function CoreStatCard({
  label,
  value,
  subtitle,
  icon,
  tone = "primary",
  badge,
}: {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: CoreIconName;
  tone?: CoreTextTone;
  badge?: ReactNode;
}) {
  return (
    <Card sx={{ height: "100%" }}>
      <CardContent sx={{ p: 2, "&:last-child": { pb: 2 } }}>
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: "center", justifyContent: "space-between" }}
        >
          <CoreText variant="caption" tone="secondary" sx={{ fontWeight: 500 }}>
            {label}
          </CoreText>
          <Box
            sx={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              width: 28,
              height: 28,
              borderRadius: 1.5,
              bgcolor: "rgba(99, 102, 241, 0.12)",
              color: "primary.light",
              flexShrink: 0,
            }}
          >
            <CoreIcon name={icon} size={16} />
          </Box>
        </Stack>

        <Stack
          direction="row"
          spacing={1}
          sx={{
            alignItems: "baseline",
            justifyContent: "space-between",
            mt: 1.25,
          }}
        >
          <CoreText variant="h5" tone={tone} tabular sx={{ fontWeight: 700 }}>
            {typeof value === "number" ? value.toLocaleString() : value}
          </CoreText>
          {badge}
        </Stack>

        {subtitle && (
          <CoreText
            variant="caption"
            tone="secondary"
            sx={{ display: "block", mt: 0.5 }}
          >
            {subtitle}
          </CoreText>
        )}
      </CardContent>
    </Card>
  );
}
