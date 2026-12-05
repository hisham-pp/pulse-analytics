"use client";

import Autocomplete, { type AutocompleteProps } from "@mui/material/Autocomplete";
import TextField from "@mui/material/TextField";

type CoreAutocompleteProps<T> = Omit<
  AutocompleteProps<T, false, boolean, false>,
  "renderInput"
> & {
  placeholder?: string;
};

export function CoreAutocomplete<T>({
  placeholder = "Select option",
  ...props
}: CoreAutocompleteProps<T>) {
  return (
    <Autocomplete
      {...props}
      size="small"
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={placeholder}
          sx={{
            "& .MuiOutlinedInput-root": {
              backgroundColor: "#18181b",
              color: "#e4e4e7",
              fontSize: "0.875rem",
              "& fieldset": {
                borderColor: "#3f3f46",
              },
              "&:hover fieldset": {
                borderColor: "#52525b",
              },
              "&.Mui-focused fieldset": {
                borderColor: "#6366f1",
              },
            },
            "& .MuiInputBase-input": {
              color: "#e4e4e7",
            },
          }}
        />
      )}
      sx={{
        "& .MuiAutocomplete-popupIndicator": {
          color: "#a1a1aa",
        },
        "& .MuiAutocomplete-clearIndicator": {
          color: "#a1a1aa",
        },
        ...props.sx,
      }}
      slotProps={{
        paper: {
          sx: {
            backgroundColor: "#18181b",
            color: "#e4e4e7",
            border: "1px solid #3f3f46",
            "& .MuiAutocomplete-option": {
              fontSize: "0.875rem",
              "&:hover": {
                backgroundColor: "#27272a",
              },
              "&.Mui-focused": {
                backgroundColor: "#27272a",
              },
              '&[aria-selected="true"]': {
                backgroundColor: "#3f3f46",
                "&:hover": {
                  backgroundColor: "#52525b",
                },
              },
            },
            "& .MuiAutocomplete-noOptions": {
              fontSize: "0.875rem",
              color: "#a1a1aa",
            },
          },
        },
      }}
    />
  );
}
