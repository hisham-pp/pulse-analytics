"use client";
"use client";

import { type ReactNode, useEffect, useRef } from "react";
import Box from "@mui/material/Box";
import Card, { type CardProps } from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Chip from "@mui/material/Chip";
import Divider from "@mui/material/Divider";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { alpha } from "@mui/material/styles";
import { muteHexColor } from "../theme/mutedColors";
import { CoreText } from "../core";

export function ChartCard({
  title,
  subtitle,
  icon,
  iconColor,
  action,
  footer,
  children,
  sx,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  iconColor?: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  sx?: CardProps["sx"];
}) {
  const resolvedIconColor = iconColor
    ? muteHexColor(iconColor)
    : "text.secondary";

  return (
    <Card
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        ...sx,
      }}
    >
      <Stack
        direction="row"
        spacing={1.5}
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          px: 2.5,
          py: 1.75,
          flexWrap: "wrap",
          gap: 1,
        }}
      >
        <Stack direction="row" spacing={1.25} sx={{ minWidth: 0, alignItems: "center" }}>
          {icon ? (
            <Box
              sx={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                color: resolvedIconColor,
                flexShrink: 0,
              }}
            >
              {icon}
            </Box>
          ) : null}
          <Box sx={{ minWidth: 0 }}>
            <CoreText variant="subtitle2" component="h2" truncate>
              {title}
            </CoreText>
            {subtitle ? (
              <CoreText
                variant="caption"
                tone="secondary"
                sx={{ display: "block", mt: 0.25 }}
              >
                {subtitle}
              </CoreText>
            ) : null}
          </Box>
        </Stack>
        {action ? (
          <Stack
            direction="row"
            spacing={1}
            sx={{ alignItems: "center", flexWrap: "wrap", flexShrink: 0 }}
          >
            {action}
          </Stack>
        ) : null}
      </Stack>

      <Divider />

      <CardContent
        sx={{
          p: 2.5,
          flex: 1,
          display: "flex",
          flexDirection: "column",
          "&:last-child": { pb: 2.5 },
        }}
      >
        {children}
      </CardContent>

      {footer ? (
        <>
          <Divider />
          <Box sx={{ px: 2.5, py: 1.5 }}>{footer}</Box>
        </>
      ) : null}
    </Card>
  );
}

interface TooltipPayloadEntry {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string;
}

export function ChartTooltipContent({
  active,
  payload,
  label,
  valueFormatter,
  labelFormatter,
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
  label?: string | number;
  valueFormatter?: (value: number, name: string) => string;
  labelFormatter?: (label: string | number) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;

  const formattedLabel = labelFormatter
    ? labelFormatter(label ?? "")
    : String(label ?? "");

  return (
    <Paper
      variant="outlined"
      sx={{
        minWidth: 168,
        px: 1.5,
        py: 1.25,
        bgcolor: "background.paper",
        boxShadow: (theme) => theme.shadows[8],
      }}
    >
      {formattedLabel ? (
        <>
          <Typography
            variant="caption"
            sx={{ display: "block", fontWeight: 600, color: "text.primary", pb: 0.75 }}
          >
            {formattedLabel}
          </Typography>
          <Divider sx={{ mb: 0.75 }} />
        </>
      ) : null}
      <Stack spacing={0.5}>
        {payload.map((entry, idx) => {
          const rawVal = Number(entry.value ?? 0);
          const name = String(entry.name ?? entry.dataKey ?? "Value");
          const formattedValue = valueFormatter
            ? valueFormatter(rawVal, name)
            : rawVal.toLocaleString();

          return (
            <Stack
              key={`${name}-${idx}`}
              direction="row"
              spacing={2}
              sx={{ alignItems: "center", justifyContent: "space-between" }}
            >
              <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    flexShrink: 0,
                    bgcolor: entry.color || "primary.light",
                  }}
                />
                <Typography variant="caption" sx={{ color: "text.secondary" }}>
                  {name}
                </Typography>
              </Stack>
              <Typography
                variant="caption"
                sx={{
                  fontWeight: 600,
                  fontVariantNumeric: "tabular-nums",
                  color: "text.primary",
                }}
              >
                {formattedValue}
              </Typography>
            </Stack>
          );
        })}
      </Stack>
    </Paper>
  );
}

export interface SeriesConfig {
  key: string;
  label: string;
  color: string;
  total?: number;
}

export function ChartLegendPills({
  series,
  visibleKeys,
  onToggle,
}: {
  series: SeriesConfig[];
  visibleKeys: ReadonlySet<string>;
  onToggle: (key: string) => void;
}) {
  return (
    <Stack
      direction="row"
      role="group"
      aria-label="Chart series visibility"
      sx={{ flexWrap: "wrap", gap: 0.75, alignItems: "center" }}
    >
      {series.map((s) => {
        const active = visibleKeys.has(s.key);
        return (
          <Chip
            key={s.key}
            size="small"
            clickable
            aria-pressed={active}
            onClick={() => onToggle(s.key)}
            variant={active ? "filled" : "outlined"}
            icon={
              <Box
                aria-hidden="true"
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: active ? s.color : "text.disabled",
                }}
              />
            }
            label={
              <Stack direction="row" spacing={0.75} sx={{ alignItems: "center" }}>
                <span>{s.label}</span>
                {typeof s.total === "number" ? (
                  <Box
                    component="span"
                    sx={{
                      fontVariantNumeric: "tabular-nums",
                      color: active ? "text.secondary" : "text.disabled",
                    }}
                  >
                    {s.total.toLocaleString()}
                  </Box>
                ) : null}
              </Stack>
            }
            sx={{
              height: 26,
              bgcolor: active
                ? (theme) => alpha(theme.palette.primary.main, 0.1)
                : "transparent",
              borderColor: active ? "divider" : "divider",
              opacity: active ? 1 : 0.65,
              "&:hover": {
                opacity: 1,
              },
            }}
          />
        );
      })}
    </Stack>
  );
}

export function MicroSparkline({
  values,
  color = "#60a5fa",
  height = 28,
}: {
  values: number[];
  color?: string;
  height?: number;
}) {
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !values || values.length < 2) return;

    // Trigger animation by adding/removing class
    svgRef.current.classList.remove("animate-draw");
    // Force reflow to restart animation
    svgRef.current.getBoundingClientRect();
    svgRef.current.classList.add("animate-draw");
  }, [values]);

  if (!values || values.length < 2) return null;

  const width = 96;
  const max = Math.max(...values, 1);
  const min = 0;
  const range = Math.max(max - min, 1);
  const padY = 3;
  const usableH = height - padY * 2;

  const coords = values.map((val, i) => {
    const x = (i / (values.length - 1)) * width;
    const y = height - padY - ((val - min) / range) * usableH;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))] as const;
  });

  const linePath = coords
    .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x} ${y}`)
    .join(" ");

  const areaPath = `${linePath} L${width} ${height} L0 ${height} Z`;

  return (
    <Box
      ref={svgRef}
      component="svg"
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="animate-draw"
      sx={{
        width: 96,
        height,
        flexShrink: 0,
        overflow: "visible",
        "& path:last-of-type": {
          strokeDasharray: width * 2,
          strokeDashoffset: width * 2,
          animation: "sparklineDraw 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        },
        "& path:first-of-type": {
          opacity: 0,
          animation: "sparklineFade 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s forwards",
        },
        "&.animate-draw path:last-of-type": {
          animation: "sparklineDraw 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) forwards",
        },
        "&.animate-draw path:first-of-type": {
          animation: "sparklineFade 0.8s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s forwards",
        },
        "@keyframes sparklineDraw": {
          "0%": {
            strokeDashoffset: width * 2,
          },
          "100%": {
            strokeDashoffset: 0,
          },
        },
        "@keyframes sparklineFade": {
          "0%": {
            opacity: 0,
          },
          "100%": {
            opacity: 0.12,
          },
        },
      }}
    >
      <path d={areaPath} fill={color} fillOpacity={0.12} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth={1.75}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Box>
  );
}
