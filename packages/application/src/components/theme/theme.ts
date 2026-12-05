"use client";

import { createTheme, alpha } from "@mui/material/styles";

const primaryMain = "#6366f1";
const secondaryMain = "#22d3ee";
const bgDefault = "#090d16";
const bgPaper = "#111827";
const borderSubtle = "rgba(148, 163, 184, 0.14)";

export const pulseTheme = createTheme({
  palette: {
    mode: "dark",
    primary: {
      main: primaryMain,
      light: "#818cf8",
      dark: "#4f46e5",
      contrastText: "#ffffff",
    },
    secondary: {
      main: secondaryMain,
      light: "#67e8f9",
      dark: "#0891b2",
      contrastText: "#042f2e",
    },
    success: {
      main: "#10b981",
      light: "#34d399",
      dark: "#059669",
    },
    warning: {
      main: "#f59e0b",
      light: "#fbbf24",
      dark: "#d97706",
    },
    error: {
      main: "#f43f5e",
      light: "#fb7185",
      dark: "#e11d48",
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
      primary: "#f1f5f9",
      secondary: "#94a3b8",
    },
    divider: borderSubtle,
  },
  typography: {
    fontFamily: [
      "Inter",
      "-apple-system",
      "BlinkMacSystemFont",
      '"Segoe UI"',
      "Roboto",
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
    },
    subtitle1: {
      fontWeight: 600,
    },
    subtitle2: {
      fontWeight: 600,
      fontSize: "0.8125rem",
    },
    body2: {
      fontSize: "0.8125rem",
    },
    button: {
      textTransform: "none",
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 10,
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          backgroundColor: bgDefault,
          color: "#f1f5f9",
          scrollbarColor: "rgba(148, 163, 184, 0.25) transparent",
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
          borderRadius: 12,
        },
      },
    },
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundImage: "none",
          backgroundColor: "#0c1220",
          borderColor: borderSubtle,
        },
      },
    },
    MuiButton: {
      defaultProps: {
        disableElevation: true,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontSize: "0.8125rem",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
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
          backgroundColor: "#0f172a",
          color: "#94a3b8",
          fontWeight: 600,
          fontSize: "0.75rem",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: alpha("#090d16", 0.65),
          borderRadius: 8,
          "& .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(148, 163, 184, 0.22)",
          },
          "&:hover .MuiOutlinedInput-notchedOutline": {
            borderColor: "rgba(148, 163, 184, 0.42)",
          },
        },
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          backgroundColor: "#0f172a",
          border: `1px solid ${borderSubtle}`,
          fontSize: "0.75rem",
          padding: "6px 10px",
        },
      },
    },
  },
});
