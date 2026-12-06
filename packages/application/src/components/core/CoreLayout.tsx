"use client";

import type { ElementType, ReactNode } from "react";
import Box, { type BoxProps } from "@mui/material/Box";
import Collapse, { type CollapseProps } from "@mui/material/Collapse";
import Divider from "@mui/material/Divider";
import Grid, { type GridProps } from "@mui/material/Grid";
import Stack, { type StackProps } from "@mui/material/Stack";
import { CoreText } from "./CoreTypography";

export type CoreBoxProps<C extends ElementType = "div"> = BoxProps<
  C,
  { component?: C }
>;
export function CoreBox<C extends ElementType = "div">(
  props: CoreBoxProps<C>,
) {
  return <Box {...props} />;
}

export interface CoreStackProps extends StackProps {
  alignItems?: "flex-start" | "center" | "flex-end" | "stretch" | "baseline" | Record<string, string>;
  justifyContent?:
    | "flex-start"
    | "center"
    | "flex-end"
    | "space-between"
    | "space-around"
    | "space-evenly"
    | Record<string, string>;
}

export function CoreStack({
  alignItems,
  justifyContent,
  sx,
  ...rest
}: CoreStackProps) {
  const mergedSx =
    alignItems !== undefined || justifyContent !== undefined
      ? [{ alignItems, justifyContent }, ...(Array.isArray(sx) ? sx : [sx])]
      : sx;

  return <Stack sx={mergedSx} {...rest} />;
}

export type CoreGridProps = GridProps;
export function CoreGrid(props: CoreGridProps) {
  return <Grid {...props} />;
}

export function CoreDivider({
  sx,
  orientation = "horizontal",
  flexItem = false,
}: {
  sx?: BoxProps["sx"];
  orientation?: "horizontal" | "vertical";
  flexItem?: boolean;
}) {
  return <Divider orientation={orientation} flexItem={flexItem} sx={sx} />;
}

export function CoreCollapse(props: CollapseProps) {
  return <Collapse {...props} />;
}

export function CoreSectionHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
}) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      sx={{
        alignItems: { xs: "flex-start", sm: "center" },
        justifyContent: "space-between",
        mb: 2,
      }}
    >
      <Box>
        <CoreText variant="subtitle1" component="h2">
          {title}
        </CoreText>
        {subtitle && (
          <CoreText variant="body2" tone="secondary" sx={{ mt: 0.25 }}>
            {subtitle}
          </CoreText>
        )}
      </Box>
      {action ? <Box sx={{ flexShrink: 0 }}>{action}</Box> : null}
    </Stack>
  );
}
