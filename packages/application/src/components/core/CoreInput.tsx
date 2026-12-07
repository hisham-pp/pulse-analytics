"use client";

import { useId, useRef, type ReactNode } from "react";
import FormControl from "@mui/material/FormControl";
import FormControlLabel from "@mui/material/FormControlLabel";
import InputAdornment from "@mui/material/InputAdornment";
import InputLabel from "@mui/material/InputLabel";
import MenuItem from "@mui/material/MenuItem";
import Radio, { type RadioProps } from "@mui/material/Radio";
import Select, { type SelectChangeEvent } from "@mui/material/Select";
import Switch from "@mui/material/Switch";
import TextField, { type TextFieldProps } from "@mui/material/TextField";
import { CoreIcon, type CoreIconName } from "./CoreIcon";

export interface CoreTextFieldProps extends Omit<TextFieldProps, "variant"> {
  startIcon?: CoreIconName;
  endAdornmentNode?: ReactNode;
}

export function CoreTextField({
  startIcon,
  endAdornmentNode,
  size = "small",
  slotProps,
  ...rest
}: CoreTextFieldProps) {
  const existingInputSlot =
    slotProps && typeof slotProps.input === "object" ? slotProps.input : undefined;

  return (
    <TextField
      variant="outlined"
      size={size}
      slotProps={{
        ...slotProps,
        input: {
          ...existingInputSlot,
          ...(startIcon
            ? {
                startAdornment: (
                  <InputAdornment position="start">
                    <CoreIcon name={startIcon} size={16} />
                  </InputAdornment>
                ),
              }
            : {}),
          ...(endAdornmentNode
            ? {
                endAdornment: (
                  <InputAdornment position="end">
                    {endAdornmentNode}
                  </InputAdornment>
                ),
              }
            : {}),
        },
      }}
      {...rest}
    />
  );
}

export interface CoreSelectOption {
  value: string;
  label: string;
}

export function CoreSelect({
  label,
  value,
  options,
  onChange,
  placeholder,
  size = "small",
  minWidth = 140,
  fullWidth = false,
  disabled = false,
  ariaLabel,
}: {
  label?: string;
  value: string;
  options: readonly CoreSelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  size?: "small" | "medium";
  minWidth?: number | string;
  fullWidth?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const labelId = useId();
  const controlRef = useRef<HTMLDivElement>(null);
  const handleChange = (e: SelectChangeEvent<string>) => {
    onChange(e.target.value);
  };

  return (
    <FormControl
      ref={controlRef}
      size={size}
      fullWidth={fullWidth}
      disabled={disabled}
      sx={{ minWidth: fullWidth ? undefined : minWidth }}
    >
      {label ? <InputLabel id={labelId}>{label}</InputLabel> : null}
      <Select
        labelId={label ? labelId : undefined}
        label={label}
        value={value}
        displayEmpty={Boolean(placeholder)}
        onChange={handleChange}
        MenuProps={{
          // Portal inside the nearest native <dialog> when present so top-layer modals do not make the menu inert or obscured
          container: () =>
            controlRef.current?.closest("dialog") ??
            (typeof document !== "undefined" ? document.body : null),
        }}
        inputProps={{ "aria-label": ariaLabel ?? label ?? placeholder }}
      >
        {placeholder ? (
          <MenuItem value="">
            <em>{placeholder}</em>
          </MenuItem>
        ) : null}
        {options.map((opt) => (
          <MenuItem key={opt.value} value={opt.value}>
            {opt.label}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}

export type CoreRadioProps = RadioProps;
export function CoreRadio(props: CoreRadioProps) {
  return <Radio {...props} />;
}

export function CoreSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <FormControlLabel
      control={
        <Switch
          size="small"
          color="success"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
      }
      label={label}
      sx={{
        m: 0,
        "& .MuiFormControlLabel-label": {
          fontSize: "0.75rem",
          fontWeight: 600,
          color: "text.secondary",
        },
      }}
    />
  );
}
