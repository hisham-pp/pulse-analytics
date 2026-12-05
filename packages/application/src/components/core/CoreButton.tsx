"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import Button, { type ButtonProps } from "@mui/material/Button";
import IconButton, { type IconButtonProps } from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { CoreIcon, type CoreIconName } from "./CoreIcon";

export interface CoreButtonProps extends ButtonProps {
  startIconName?: CoreIconName;
  endIconName?: CoreIconName;
}

export function CoreButton({
  startIconName,
  endIconName,
  startIcon,
  endIcon,
  children,
  ...rest
}: CoreButtonProps) {
  return (
    <Button
      startIcon={
        startIcon ?? (startIconName ? <CoreIcon name={startIconName} size={16} /> : undefined)
      }
      endIcon={
        endIcon ?? (endIconName ? <CoreIcon name={endIconName} size={16} /> : undefined)
      }
      {...rest}
    >
      {children}
    </Button>
  );
}

export interface CoreIconButtonProps extends IconButtonProps {
  icon: CoreIconName;
  iconSize?: "small" | "medium" | "large" | number;
  spin?: boolean;
}

export function CoreIconButton({
  icon,
  iconSize = 18,
  spin = false,
  ...rest
}: CoreIconButtonProps) {
  return (
    <IconButton {...rest}>
      <CoreIcon name={icon} size={iconSize} spin={spin} />
    </IconButton>
  );
}

export interface ToggleOption<T extends string> {
  value: T;
  label: string;
}

export function CoreToggleGroup<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = "small",
}: {
  value: T;
  options: readonly ToggleOption<T>[];
  onChange: (next: T) => void;
  ariaLabel: string;
  size?: "small" | "medium";
}) {
  return (
    <ToggleButtonGroup
      exclusive
      size={size}
      value={value}
      aria-label={ariaLabel}
      onChange={(_e, next) => {
        if (next !== null) onChange(next as T);
      }}
      sx={{
        backgroundColor: "rgba(9, 13, 22, 0.7)",
        border: "1px solid rgba(148, 163, 184, 0.16)",
        borderRadius: 2,
        p: 0.25,
        "& .MuiToggleButton-root": {
          border: 0,
          borderRadius: "6px !important",
          px: 1.25,
          py: 0.45,
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "text.secondary",
          textTransform: "none",
          "&.Mui-selected": {
            backgroundColor: "rgba(99, 102, 241, 0.22)",
            color: "primary.light",
          },
        },
      }}
    >
      {options.map((opt) => (
        <ToggleButton key={opt.value} value={opt.value}>
          {opt.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}

export function CoreMenuButton({
  label,
  iconName,
  items,
  variant = "outlined",
}: {
  label: string;
  iconName?: CoreIconName;
  items: { label: string; onClick: () => void; iconName?: CoreIconName }[];
  variant?: ButtonProps["variant"];
}) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);

  const handleOpen = (e: MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(e.currentTarget);
  };

  return (
    <>
      <CoreButton
        size="small"
        variant={variant}
        startIconName={iconName}
        endIconName="expandMore"
        onClick={handleOpen}
        aria-haspopup="menu"
        aria-expanded={Boolean(anchorEl)}
      >
        {label}
      </CoreButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        slotProps={{
          paper: {
            sx: { minWidth: 160, mt: 0.5 },
          },
        }}
      >
        {items.map((item) => (
          <MenuItem
            key={item.label}
            onClick={() => {
              setAnchorEl(null);
              item.onClick();
            }}
            sx={{ gap: 1.25, fontSize: "0.8125rem" }}
          >
            {item.iconName ? <CoreIcon name={item.iconName} size={16} /> : null}
            {item.label}
          </MenuItem>
        ))}
      </Menu>
    </>
  );
}

export function CoreActionRow({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
