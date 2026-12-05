"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type SyntheticEvent,
} from "react";
import Autocomplete, {
  type AutocompleteCloseReason,
  type AutocompleteProps,
} from "@mui/material/Autocomplete";
import Paper, { type PaperProps } from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import { Plus } from "lucide-react";

export interface DropdownAction {
  label: string;
  onClick: () => void;
}

const DropdownActionContext = createContext<{
  label: string;
  onAction: () => void;
} | null>(null);

function DropdownPaper({ children, ...paperProps }: PaperProps) {
  const action = useContext(DropdownActionContext);

  return (
    <Paper {...paperProps}>
      {children}
      {action && (
        <div
          className="border-t border-zinc-800 p-1.5"
          onMouseDown={(e) => {
            e.preventDefault();
          }}
        >
          <button
            type="button"
            onClick={action.onAction}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-medium text-indigo-400 transition hover:bg-indigo-500/10 hover:text-indigo-300"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>{action.label}</span>
          </button>
        </div>
      )}
    </Paper>
  );
}

type CoreAutocompleteProps<T> = Omit<
  AutocompleteProps<T, false, boolean, false>,
  "renderInput"
> & {
  placeholder?: string;
  dropdownAction?: DropdownAction;
};

export function CoreAutocomplete<T>({
  placeholder = "Select option",
  dropdownAction,
  open: controlledOpen,
  onOpen,
  onClose,
  ...props
}: CoreAutocompleteProps<T>) {
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;

  const handleOpen = (event: SyntheticEvent) => {
    if (!isControlled) {
      setInternalOpen(true);
    }
    onOpen?.(event);
  };

  const handleClose = (
    event: SyntheticEvent,
    reason: AutocompleteCloseReason,
  ) => {
    if (!isControlled) {
      setInternalOpen(false);
    }
    onClose?.(event, reason);
  };

  const actionValue = useMemo(() => {
    if (!dropdownAction) return null;
    return {
      label: dropdownAction.label,
      onAction: () => {
        if (!isControlled) {
          setInternalOpen(false);
        }
        dropdownAction.onClick();
      },
    };
  }, [dropdownAction, isControlled]);

  const autocomplete = (
    <Autocomplete
      {...props}
      open={dropdownAction || isControlled ? open : undefined}
      onOpen={dropdownAction || onOpen ? handleOpen : undefined}
      onClose={dropdownAction || onClose ? handleClose : undefined}
      slots={dropdownAction ? { ...props.slots, paper: DropdownPaper } : props.slots}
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
        ...props.slotProps,
        paper: {
          ...props.slotProps?.paper,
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

  if (!actionValue) {
    return autocomplete;
  }

  return (
    <DropdownActionContext.Provider value={actionValue}>
      {autocomplete}
    </DropdownActionContext.Provider>
  );
}
