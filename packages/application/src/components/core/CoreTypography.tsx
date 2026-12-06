"use client";

import { useState, type ElementType, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Typography, { type TypographyProps } from "@mui/material/Typography";
import { CoreButton } from "./CoreButton";

export type CoreTextTone =
  | "primary"
  | "secondary"
  | "accent"
  | "success"
  | "warning"
  | "error"
  | "info";

const TONE_MAP: Record<CoreTextTone, string> = {
  primary: "text.primary",
  secondary: "text.secondary",
  accent: "primary.light",
  success: "success.light",
  warning: "warning.light",
  error: "error.light",
  info: "info.light",
};

export interface CoreTextProps extends Omit<TypographyProps, "color"> {
  children?: ReactNode;
  tone?: CoreTextTone;
  mono?: boolean;
  tabular?: boolean;
  truncate?: boolean;
  component?: ElementType;
  htmlFor?: string;
}

export function CoreText({
  children,
  tone = "primary",
  mono = false,
  tabular = false,
  truncate = false,
  sx,
  ...rest
}: CoreTextProps) {
  return (
    <Typography
      color={TONE_MAP[tone]}
      noWrap={truncate}
      sx={{
        ...(mono
          ? {
              fontFamily:
                'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
            }
          : {}),
        ...(tabular ? { fontVariantNumeric: "tabular-nums" } : {}),
        ...sx,
      }}
      {...rest}
    >
      {children}
    </Typography>
  );
}

export function CoreCode({
  children,
  tone = "accent",
}: {
  children: ReactNode;
  tone?: CoreTextTone;
}) {
  return (
    <Box
      component="code"
      sx={{
        px: 0.75,
        py: 0.2,
        borderRadius: 1,
        bgcolor: "rgba(255, 255, 255, 0.07)",
        color: TONE_MAP[tone],
        fontFamily:
          'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
        fontSize: "0.78em",
      }}
    >
      {children}
    </Box>
  );
}

export function CoreCodeBlock({
  code,
  copyable = true,
  maxHeight = 420,
}: {
  code: string;
  copyable?: boolean;
  maxHeight?: number;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <Box
      sx={{
        position: "relative",
        borderRadius: 1,
        border: "1px solid",
        borderColor: "divider",
        bgcolor: "background.default",
      }}
    >
      {copyable ? (
        <Box sx={{ position: "absolute", top: 10, right: 10, zIndex: 1 }}>
          <CoreButton
            size="small"
            variant="outlined"
            startIconName={copied ? "check" : "copy"}
            color={copied ? "success" : "primary"}
            onClick={() => void handleCopy()}
          >
            {copied ? "Copied" : "Copy"}
          </CoreButton>
        </Box>
      ) : null}
      <Box
        component="pre"
        sx={{
          m: 0,
          p: 2,
          pr: copyable ? 12 : 2,
          overflow: "auto",
          maxHeight,
          fontFamily:
            'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
          fontSize: "0.78rem",
          lineHeight: 1.6,
          color: "text.primary",
        }}
      >
        {code}
      </Box>
    </Box>
  );
}
