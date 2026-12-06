"use client";

import {
  createContext,
  useContext,
  useId,
  useMemo,
  useState,
  type SyntheticEvent,
} from "react";
import Autocomplete, {
  type AutocompleteCloseReason,
  type AutocompleteProps,
} from "@mui/material/Autocomplete";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import Paper, { type PaperProps } from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import { CoreIcon } from "./CoreIcon";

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
        <>
          <Divider />
          <Box
            sx={{ p: 0.75 }}
            onMouseDown={(e) => {
              e.preventDefault();
            }}
          >
            <Button
              type="button"
              fullWidth
              size="small"
              color="primary"
              startIcon={<CoreIcon name="plus" size={16} />}
              onClick={action.onAction}
              sx={{ justifyContent: "flex-start" }}
            >
              {action.label}
            </Button>
          </Box>
        </>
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
  inputId?: string;
  inputName?: string;
  ariaLabel?: string;
};

export function CoreAutocomplete<T>({
  placeholder = "Select option",
  dropdownAction,
  inputId,
  inputName,
  ariaLabel,
  open: controlledOpen,
  onOpen,
  onClose,
  ...props
}: CoreAutocompleteProps<T>) {
  const generatedId = useId();
  const resolvedInputId = inputId ?? `autocomplete-${generatedId}`;
  const resolvedInputName = inputName ?? resolvedInputId;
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
      id={props.id ?? resolvedInputId}
      open={dropdownAction || isControlled ? open : undefined}
      onOpen={dropdownAction || onOpen ? handleOpen : undefined}
      onClose={dropdownAction || onClose ? handleClose : undefined}
      slots={
        dropdownAction ? { ...props.slots, paper: DropdownPaper } : props.slots
      }
      size="small"
      renderInput={(params) => (
        <TextField
          {...params}
          name={resolvedInputName}
          placeholder={placeholder}
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.slotProps.htmlInput,
              id: resolvedInputId,
              name: resolvedInputName,
              autoComplete: "off",
              "aria-label": ariaLabel ?? placeholder,
            },
          }}
        />
      )}
      slotProps={{
        ...props.slotProps,
        paper: {
          ...props.slotProps?.paper,
          sx: {
            borderColor: "rgba(255, 255, 255, 0.16)",
            "& .MuiAutocomplete-option": {
              fontSize: "0.8125rem",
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
