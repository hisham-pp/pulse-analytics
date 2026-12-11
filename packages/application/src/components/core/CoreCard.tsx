"use client";

import type { ElementType, ReactNode } from "react";
import Box from "@mui/material/Box";
import Card, { type CardProps } from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Divider from "@mui/material/Divider";
import Paper, { type PaperProps } from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import { MUTED_ICON_COLORS, muteHexColor } from "../theme/mutedColors";
import { CoreIcon, type CoreIconName } from "./CoreIcon";
import { CoreText, type CoreTextTone } from "./CoreTypography";
import { NumberFlowValue } from "@/components/NumberFlowValue";

const MUTED_ICON_BY_TONE: Partial<Record<CoreTextTone, string>> = {
  accent: MUTED_ICON_COLORS.primary,
  success: MUTED_ICON_COLORS.success,
  warning: MUTED_ICON_COLORS.warning,
  error: MUTED_ICON_COLORS.error,
  info: MUTED_ICON_COLORS.info,
};

export type CorePaperProps<C extends ElementType = "div"> = PaperProps<
  C,
  { component?: C }
>;
export function CorePaper<C extends ElementType = "div">({
  children,
  ...rest
}: CorePaperProps<C>) {
  return <Paper {...rest}>{children}</Paper>;
}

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
  footer,
  children,
  padding = 2.5,
  sx,
}: {
  title?: string;
  subtitle?: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  padding?: number;
  sx?: CardProps["sx"];
}) {
  return (
    <Card sx={{ height: "100%", display: "flex", flexDirection: "column", ...sx }}>
      {(title || action) && (
        <>
          <Stack
            direction="row"
            spacing={1.5}
            sx={{
              alignItems: "center",
              justifyContent: "space-between",
              px: padding,
              py: 1.75,
              flexWrap: "wrap",
              gap: 1,
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              {title && (
                <CoreText variant="subtitle2" component="h2">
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
          <Divider />
        </>
      )}
      <CardContent
        sx={{
          p: padding,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          "&:last-child": { pb: padding },
        }}
      >
        {children}
      </CardContent>
      {footer ? (
        <>
          <Divider />
          <Box sx={{ px: padding, py: 1.25 }}>{footer}</Box>
        </>
      ) : null}
    </Card>
  );
}

export function CoreStatCard({
  label,
  value,
  subtitle,
  icon,
  iconColor,
  tone = "primary",
  badge,
}: {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: CoreIconName;
  iconColor?: string;
  tone?: CoreTextTone;
  badge?: ReactNode;
}) {
  const resolvedIconColor = iconColor
    ? muteHexColor(iconColor)
    : (MUTED_ICON_BY_TONE[tone] ?? "text.secondary");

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
              color: resolvedIconColor,
              display: "inline-flex",
              alignItems: "center",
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
            mt: 1,
          }}
        >
          <CoreText variant="h5" tone={tone} tabular sx={{ fontWeight: 700 }}>
            <NumberFlowValue 
              value={value} 
              fallback={typeof value === "string" ? value : "—"}
            />
          </CoreText>
          {badge}
        </Stack>

        {subtitle && (
          <CoreText
            variant="caption"
            tone="secondary"
            truncate
            sx={{ display: "block", mt: 0.5 }}
          >
            {subtitle}
          </CoreText>
        )}
      </CardContent>
    </Card>
  );
}
