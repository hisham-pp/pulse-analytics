"use client";

import { alpha, createTheme } from "@mui/material/styles";
import { MUTED_BADGE_STYLES } from "./mutedColors";

const primaryMain = "#3b82f6";
const secondaryMain = "#0ea5e9";
const bgDefault = "#000000";
const bgPaper = "#08080a";
const bgSubtle = "#0f0f12";
const bgElevated = "#18181b";
const borderSubtle = "rgba(255, 255, 255, 0.1)";
const borderStrong = "rgba(255, 255, 255, 0.2)";
const textPrimary = "#f4f4f5";
const textSecondary = "#a1a1aa";
const textMuted = "#71717a";
const autofillBg = "#0a0f1a";
const autofillBorder = "rgba(96, 165, 250, 0.55)";

const CHIP_COLOR_ENTRIES = [
  ["Primary", MUTED_BADGE_STYLES.primary],
  ["Secondary", MUTED_BADGE_STYLES.secondary],
  ["Success", MUTED_BADGE_STYLES.success],
  ["Warning", MUTED_BADGE_STYLES.warning],
  ["Error", MUTED_BADGE_STYLES.error],
  ["Info", MUTED_BADGE_STYLES.info],
] as const;

const MUTED_CHIP_COLOR_OVERRIDES = Object.fromEntries(
  CHIP_COLOR_ENTRIES.flatMap(([name, badge]) => [
    [
      `&.MuiChip-outlined.MuiChip-color${name}`,
      {
        color: badge.color,
        backgroundColor: badge.bgcolor,
        borderColor: badge.borderColor,
        "&.MuiChip-clickable:hover": {
          backgroundColor: badge.hoverBgcolor,
        },
        "& .MuiChip-deleteIcon": {
          color: alpha(badge.color, 0.72),
          "&:hover, &:active": {
            color: badge.color,
          },
        },
      },
    ],
    [
      `&.MuiChip-filled.MuiChip-color${name}`,
      {
        color: badge.color,
        backgroundColor: badge.filledBgcolor,
        border: `1px solid ${badge.borderColor}`,
        "&.MuiChip-clickable:hover": {
          backgroundColor: badge.hoverBgcolor,
        },
        "& .MuiChip-deleteIcon": {
          color: alpha(badge.color, 0.72),
          "&:hover, &:active": {
            color: badge.color,
          },
        },
      },
    ],
  ]),
);

export const pulseTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: primaryMain,
      light: "#60a5fa",
      dark: "#2563eb",
      contrastText: "#ffffff",
    },
    secondary: {
      main: secondaryMain,
      light: "#38bdf8",
      dark: "#0284c7",
      contrastText: "#ffffff",
    },
    success: {
      main: "#22c55e",
      light: "#4ade80",
      dark: "#16a34a",
    },
    warning: {
      main: "#f59e0b",
      light: "#fbbf24",
      dark: "#d97706",
    },
    error: {
      main: "#ef4444",
      light: "#f87171",
      dark: "#dc2626",
    },
    info: {
      main: "#38bdf8",
      light: "#7dd3fc",
      dark: "#0284c7",
    },
    background: {
      default: bgDefault,
      paper: bgPaper,
    },
    text: {
      primary: textPrimary,
      secondary: textSecondary,
    },
    divider: borderSubtle,
  },
  typography: {
    fontFamily: [
      "-apple-system",
      "BlinkMacSystemFont",
      '"Segoe UI"',
      "Roboto",
      '"Helvetica Neue"',
      "Arial",
      "sans-serif",
    ].join(","),
    h4: {
      fontWeight: 700,
      letterSpacing: "-0.02em",
    },
    h5: {
      fontWeight: 700,
      letterSpacing: "-0.015em",
    },
    h6: {
      fontWeight: 600,
      letterSpacing: "-0.01em",
      fontSize: "1rem",
    },
    subtitle1: {
      fontWeight: 600,
      fontSize: "0.9375rem",
    },
    subtitle2: {
      fontWeight: 600,
      fontSize: "0.875rem",
    },
    body1: {
      fontSize: "0.875rem",
    },
    body2: {
      fontSize: "0.8125rem",
    },
    caption: {
      fontSize: "0.75rem",
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 6,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: bgDefault,
          color: textPrimary,
          scrollbarColor: "#3f3f46 #000000",
          WebkitFontSmoothing: "antialiased",
          MozOsxFontSmoothing: "grayscale",
        },
        ":focus-visible": {
          outline: "2px solid #60a5fa",
          outlineOffset: "2px",
        },
      },
    },
    MuiAppBar: {
      defaultProps: {
        elevation: 0,
        color: "transparent",
      },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: bgDefault,
          borderBottom: `1px solid ${borderSubtle}`,
        },
      },
    },
    MuiPaper: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: bgPaper,
          border: `1px solid ${borderSubtle}`,
        },
      },
    },
    MuiCard: {
      defaultProps: {
        elevation: 0,
      },
      styleOverrides: {
        root: {
          backgroundImage: "none",
          backgroundColor: bgPaper,
          border: `1px solid ${borderSubtle}`,
          borderRadius: 8,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundImage: "none",
          backgroundColor: bgDefault,
          borderRight: `1px solid ${borderSubtle}`,
          borderTop: 0,
          borderBottom: 0,
          borderLeft: 0,
        },
      },
    },
    MuiListSubheader: {
      styleOverrides: {
        root: {
          backgroundColor: "transparent",
          color: textMuted,
          fontSize: "0.6875rem",
          fontWeight: 700,
          letterSpacing: "0.08em",
          lineHeight: "28px",
          textTransform: "uppercase",
        },
      },
    },
    MuiListItemButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          paddingTop: 7,
          paddingBottom: 7,
          paddingLeft: 10,
          paddingRight: 10,
          marginBottom: 2,
          color: textSecondary,
          "&:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            color: textPrimary,
          },
          "&.Mui-selected": {
            backgroundColor: "rgba(255, 255, 255, 0.09)",
            color: "#ffffff",
            "&:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.13)",
            },
          },
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontSize: "0.8125rem",
          paddingLeft: 14,
          paddingRight: 14,
        },
        outlined: {
          borderColor: borderStrong,
          color: textPrimary,
          "&:hover": {
            borderColor: "rgba(255, 255, 255, 0.3)",
            backgroundColor: "rgba(255, 255, 255, 0.05)",
          },
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          color: textSecondary,
          "&:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.07)",
            color: textPrimary,
          },
        },
      },
    },
    MuiToggleButtonGroup: {
      styleOverrides: {
        root: {
          backgroundColor: bgDefault,
          border: `1px solid ${borderSubtle}`,
          borderRadius: 6,
          padding: 2,
        },
      },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: {
          border: 0,
          borderRadius: "4px !important",
          padding: "4px 10px",
          fontSize: "0.75rem",
          fontWeight: 600,
          color: textSecondary,
          textTransform: "none",
          "&:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.05)",
            color: textPrimary,
          },
          "&.Mui-selected": {
            backgroundColor: bgElevated,
            color: "#ffffff",
            "&:hover": {
              backgroundColor: "#27272a",
            },
          },
        },
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          minHeight: 36,
        },
        indicator: {
          height: 2,
          borderRadius: 1,
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: {
          minHeight: 36,
          paddingTop: 6,
          paddingBottom: 6,
          fontSize: "0.8125rem",
          fontWeight: 600,
          textTransform: "none",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
          fontSize: "0.75rem",
          "& .MuiChip-icon": {
            color: "inherit",
          },
          "&.MuiChip-outlined.MuiChip-colorDefault": {
            color: textSecondary,
            borderColor: borderSubtle,
            backgroundColor: "rgba(255, 255, 255, 0.03)",
            "&.MuiChip-clickable:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.07)",
              borderColor: borderStrong,
            },
          },
          "&.MuiChip-filled.MuiChip-colorDefault": {
            color: textPrimary,
            backgroundColor: "rgba(255, 255, 255, 0.06)",
            border: `1px solid ${borderSubtle}`,
            "&.MuiChip-clickable:hover": {
              backgroundColor: "rgba(255, 255, 255, 0.1)",
            },
          },
          ...MUTED_CHIP_COLOR_OVERRIDES,
          "@media (forced-colors: active)": {
            borderColor: "ButtonBorder",
          },
          "&.MuiChip-sizeSmall .MuiChip-icon": {
            fontSize: "1em",
            marginLeft: 8,
            marginRight: -3,
          },
          "&.MuiChip-sizeMedium .MuiChip-icon": {
            fontSize: "1em",
            marginLeft: 10,
            marginRight: -4,
          },
          "&.MuiChip-outlined.MuiChip-sizeSmall .MuiChip-icon": {
            fontSize: "1em",
            marginLeft: 8,
            marginRight: -3,
          },
          "&.MuiChip-outlined.MuiChip-sizeMedium .MuiChip-icon": {
            fontSize: "1em",
            marginLeft: 10,
            marginRight: -4,
          },
        },
        label: {
          ".MuiChip-sizeSmall &": {
            paddingLeft: 9,
            paddingRight: 9,
          },
          ".MuiChip-sizeMedium &": {
            paddingLeft: 12,
            paddingRight: 12,
          },
        },
      },
    },
    MuiBackdrop: {
      styleOverrides: {
        root: {
          backgroundColor: "rgba(0, 0, 0, 0.76)",
          backdropFilter: "blur(4px)",
        },
        invisible: {
          backgroundColor: "transparent",
          backdropFilter: "none",
        },
      },
    },
    MuiTableContainer: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          border: `1px solid ${borderSubtle}`,
          backgroundColor: bgDefault,
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: {
          borderColor: borderSubtle,
          fontSize: "0.8125rem",
          padding: "10px 14px",
        },
        head: {
          backgroundColor: bgSubtle,
          color: textSecondary,
          fontWeight: 600,
          fontSize: "0.75rem",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          whiteSpace: "nowrap",
        },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          "&.MuiTableRow-hover:hover": {
            backgroundColor: "rgba(255, 255, 255, 0.04)",
          },
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        root: {
          borderTop: `1px solid ${borderSubtle}`,
          color: textSecondary,
          fontSize: "0.75rem",
        },
        selectLabel: {
          fontSize: "0.75rem",
          color: textSecondary,
        },
        displayedRows: {
          fontSize: "0.75rem",
          fontVariantNumeric: "tabular-nums",
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: bgDefault,
          borderRadius: 6,
          fontSize: "0.8125rem",
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: borderStrong,
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(255, 255, 255, 0.3)",
          },
          "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
            borderColor: primaryMain,
          },
          "&:has(input:is(:autofill, :-webkit-autofill))": {
            backgroundColor: autofillBg,
          },
          "&:has(input:is(:autofill, :-webkit-autofill)) .MuiOutlinedInput-notchedOutline": {
            borderWidth: 2,
            borderColor: autofillBorder,
          },
          "&.Mui-focused:has(input:is(:autofill, :-webkit-autofill)) .MuiOutlinedInput-notchedOutline": {
            borderWidth: 2,
            borderColor: primaryMain,
          },
          "&:has(input:is(:autofill, :-webkit-autofill):focus-visible)": {
            outline: "2px solid #60a5fa",
            outlineOffset: "2px",
          },
          "& input:is(:autofill, :-webkit-autofill)": {
            borderRadius: "inherit",
            boxShadow: `inset 0 0 0 100vmax ${autofillBg}`,
            WebkitTextFillColor: textPrimary,
            caretColor: textPrimary,
          },
          "&:has(.MuiInputAdornment-positionStart) input:is(:autofill, :-webkit-autofill)": {
            borderStartStartRadius: 0,
            borderEndStartRadius: 0,
          },
          "&:has(.MuiInputAdornment-positionEnd) input:is(:autofill, :-webkit-autofill)": {
            borderStartEndRadius: 0,
            borderEndEndRadius: 0,
          },
        },
      },
    },
    MuiInputLabel: {
      styleOverrides: {
        root: {
          fontSize: "0.8125rem",
          color: textSecondary,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: {
          backgroundColor: bgPaper,
          border: `1px solid ${borderStrong}`,
          borderRadius: 8,
        },
      },
    },
    MuiDialogContent: {
      styleOverrides: {
        dividers: {
          borderColor: borderSubtle,
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: bgElevated,
          border: `1px solid ${borderStrong}`,
          fontSize: "0.75rem",
          padding: "6px 10px",
        },
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          backgroundColor: bgPaper,
          border: `1px solid ${borderStrong}`,
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: {
          borderColor: borderSubtle,
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontSize: "0.8125rem",
        },
      },
    },
  },
});
