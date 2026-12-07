"use client";

import { useId, type ReactNode } from "react";
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent, {
  type DialogContentProps,
} from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Drawer from "@mui/material/Drawer";
import Stack from "@mui/material/Stack";
import { CoreIconButton } from "./CoreButton";
import { CoreText } from "./CoreTypography";

export function CoreDialog({
  open,
  onClose,
  title,
  subtitle,
  children,
  actions,
  maxWidth = "sm",
  contentSx,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  actions?: ReactNode;
  maxWidth?: "xs" | "sm" | "md" | "lg";
  contentSx?: DialogContentProps["sx"];
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={maxWidth}
      fullWidth
      aria-labelledby="core-dialog-title"
    >
      <DialogTitle
        id="core-dialog-title"
        sx={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          gap: 2,
          pb: 1.5,
        }}
      >
        <Box>
          <CoreText variant="subtitle1" component="span" sx={{ display: "block" }}>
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
        <CoreIconButton
          icon="close"
          size="small"
          aria-label="Close dialog"
          onClick={onClose}
        />
      </DialogTitle>
      <DialogContent dividers sx={contentSx}>
        {children}
      </DialogContent>
      {actions ? (
        <DialogActions sx={{ px: 3, py: 2 }}>{actions}</DialogActions>
      ) : null}
    </Dialog>
  );
}

export function CoreDrawer({
  open,
  onClose,
  title,
  subtitle,
  anchor = "right",
  width = 640,
  headerAction,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  anchor?: "left" | "right";
  width?: number | string;
  headerAction?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();

  return (
    <Drawer
      anchor={anchor}
      open={open}
      onClose={onClose}
      slotProps={{
        backdrop: {
          sx: {
            bgcolor: "rgba(0, 0, 0, 0.78)",
            backdropFilter: "blur(4px)",
          },
        },
        paper: {
          "aria-labelledby": titleId,
          sx: {
            width: { xs: "100%", sm: width },
            maxWidth: "100vw",
            display: "flex",
            flexDirection: "column",
            ...(anchor === "right"
              ? { borderLeft: "1px solid", borderRight: 0 }
              : { borderRight: "1px solid", borderLeft: 0 }),
            borderColor: "divider",
            boxShadow: "-16px 0 48px rgba(0, 0, 0, 0.9)",
          },
        },
      }}
    >
      <Stack
        direction="row"
        spacing={2}
        sx={{
          alignItems: "center",
          justifyContent: "space-between",
          px: 2.5,
          py: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
          flexShrink: 0,
        }}
      >
        <Box sx={{ minWidth: 0, flexGrow: 1 }}>
          <CoreText id={titleId} variant="subtitle1" truncate>
            {title}
          </CoreText>
          {subtitle ? (
            <CoreText
              variant="caption"
              tone="secondary"
              truncate
              sx={{ display: "block" }}
            >
              {subtitle}
            </CoreText>
          ) : null}
        </Box>
        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexShrink: 0 }}>
          {headerAction}
          <CoreIconButton
            icon="close"
            size="small"
            aria-label="Close drawer"
            onClick={onClose}
          />
        </Stack>
      </Stack>
      <Box sx={{ p: 2.5, overflowY: "auto", flexGrow: 1 }}>{children}</Box>
    </Drawer>
  );
}
