"use client";

import { startTransition, useEffect, useState, type ReactNode } from "react";
import Tab from "@mui/material/Tab";
import Tabs, { type TabsProps } from "@mui/material/Tabs";
import { CoreIcon, type CoreIconName } from "./CoreIcon";

export interface CoreTabOption<T extends string> {
  value: T;
  label: ReactNode;
  icon?: CoreIconName;
  disabled?: boolean;
}

export interface CoreTabsProps<T extends string> {
  value: T;
  options: readonly CoreTabOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  variant?: "pill" | "underline";
  size?: "small" | "medium";
  fullWidth?: boolean;
  sx?: TabsProps["sx"];
}

export function CoreTabs<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  variant = "pill",
  size = variant === "pill" ? "small" : "medium",
  fullWidth = false,
  sx,
}: CoreTabsProps<T>) {
  const isPill = variant === "pill";
  const isSmall = size === "small";
  const [displayValue, setDisplayValue] = useState<T>(value);

  useEffect(() => {
    setDisplayValue(value);
  }, [value]);

  return (
    <Tabs
      value={displayValue}
      onChange={(_e, next) => {
        if (next !== null && next !== undefined) {
          const typed = next as T;
          setDisplayValue(typed);
          startTransition(() => {
            onChange(typed);
          });
        }
      }}
      aria-label={ariaLabel}
      variant={fullWidth ? "fullWidth" : "scrollable"}
      scrollButtons={false}
      sx={[
        isPill
          ? {
              display: fullWidth ? "flex" : "inline-flex",
              maxWidth: "100%",
              minHeight: isSmall ? 36 : 40,
              height: isSmall ? 36 : 40,
              boxSizing: "border-box",
              bgcolor: "background.default",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: "6px",
              p: "2px",
              "& .MuiTabs-scroller": {
                overflowY: "visible",
              },
              "& .MuiTabs-list, & .MuiTabs-flexContainer": {
                position: "relative",
                alignItems: "center",
              },
              "& .MuiTabs-indicator": {
                top: 0,
                bottom: 0,
                height: "100%",
                borderRadius: "4px",
                bgcolor: "#18181b",
                border: "1px solid transparent",
                zIndex: 0,
                transition:
                  "left 220ms cubic-bezier(0.4, 0, 0.2, 1), width 220ms cubic-bezier(0.4, 0, 0.2, 1)",
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                },
                "@media (forced-colors: active)": {
                  borderColor: "Highlight",
                },
              },
            }
          : {
              minHeight: isSmall ? 32 : 36,
              "& .MuiTabs-indicator": {
                height: 2,
                borderRadius: 1,
                transition:
                  "left 220ms cubic-bezier(0.4, 0, 0.2, 1), width 220ms cubic-bezier(0.4, 0, 0.2, 1)",
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                },
              },
            },
        ...(Array.isArray(sx) ? sx : sx ? [sx] : []),
      ]}
    >
      {options.map((opt) => (
        <Tab
          key={opt.value}
          value={opt.value}
          disabled={opt.disabled}
          disableRipple={isPill}
          icon={opt.icon ? <CoreIcon name={opt.icon} size={14} /> : undefined}
          iconPosition={opt.icon ? "start" : undefined}
          label={opt.label}
          sx={
            isPill
              ? {
                  position: "relative",
                  zIndex: 1,
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 1,
                  minHeight: isSmall ? 30 : 34,
                  height: isSmall ? 30 : 34,
                  minWidth: 0,
                  px: isSmall ? "12px" : "14px",
                  py: 0,
                  fontSize: isSmall ? "0.75rem" : "0.8125rem",
                  fontWeight: 600,
                  lineHeight: 1,
                  textTransform: "none",
                  borderRadius: "4px",
                  color: "text.secondary",
                  transition: "color 150ms ease, background-color 150ms ease",
                  "& > .MuiTab-icon": {
                    m: 0,
                  },
                  "&:hover:not(.Mui-selected)": {
                    color: "text.primary",
                    bgcolor: "rgba(255, 255, 255, 0.05)",
                  },
                  "&.Mui-selected": {
                    color: "#ffffff",
                  },
                  "&:focus-visible": {
                    outline: "2px solid #60a5fa",
                    outlineOffset: "-2px",
                  },
                }
              : {
                  gap: 1,
                  minHeight: isSmall ? 32 : 36,
                  py: isSmall ? 0.5 : 0.75,
                  fontSize: isSmall ? "0.75rem" : "0.8125rem",
                  fontWeight: 600,
                  textTransform: "none",
                  "& > .MuiTab-icon": {
                    m: 0,
                  },
                  "&.Mui-selected": {
                    color: "#ffffff",
                  },
                }
          }
        />
      ))}
    </Tabs>
  );
}
