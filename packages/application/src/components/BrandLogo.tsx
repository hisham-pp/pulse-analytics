"use client";

import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";

export function BrandMark({ size = 32 }: { size?: number }) {
  return (
    <Box
      component="svg"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      sx={{ flexShrink: 0, display: "block" }}
    >
      <rect width="64" height="64" rx="12" fill="#08080a" />
      <rect
        x="1.5"
        y="1.5"
        width="61"
        height="61"
        rx="10.5"
        stroke="rgba(255, 255, 255, 0.18)"
        strokeWidth="2"
      />
      <path
        d="M12 34h10l5-14 8 24 6-16 4 6h7"
        stroke="#3b82f6"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Box>
  );
}

export function BrandWordmark({
  subtitle,
  size = "md",
}: {
  subtitle?: string;
  size?: "sm" | "md" | "lg";
}) {
  const iconSize = size === "sm" ? 28 : size === "lg" ? 40 : 32;

  return (
    <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
      <BrandMark size={iconSize} />
      <Box sx={{ minWidth: 0 }}>
        <Typography
          variant={size === "lg" ? "h6" : "subtitle2"}
          component="span"
          sx={{
            display: "block",
            color: "text.primary",
            fontWeight: 700,
            letterSpacing: "-0.015em",
            lineHeight: 1.2,
          }}
        >
          Pulse Analytics
        </Typography>
        {subtitle ? (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ display: "block", lineHeight: 1.3 }}
          >
            {subtitle}
          </Typography>
        ) : null}
      </Box>
    </Stack>
  );
}
