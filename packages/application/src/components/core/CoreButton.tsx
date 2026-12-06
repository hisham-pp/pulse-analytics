"use client";

import { useState, type MouseEvent, type ReactNode } from "react";
import Button, { type ButtonProps } from "@mui/material/Button";
import IconButton, { type IconButtonProps } from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import { CoreIcon, type CoreIconName } from "./CoreIcon";
import { CoreTabs } from "./CoreTabs";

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
    <CoreTabs
      variant="pill"
      size={size}
      value={value}
      options={options}
      onChange={onChange}
      ariaLabel={ariaLabel}
    />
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
