"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo } from "react";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import Drawer from "@mui/material/Drawer";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import ListSubheader from "@mui/material/ListSubheader";
import Stack from "@mui/material/Stack";
import { BrandWordmark } from "@/components/BrandLogo";
import { CoreIcon, type CoreIconName } from "@/components/core/CoreIcon";
import { CoreIconButton } from "@/components/core/CoreButton";
import { CoreChip } from "@/components/core/CoreFeedback";
import { useDashboardContext } from "@/hooks/useDashboardContext";

export const SIDEBAR_WIDTH = 252;

export type TabId =
  | "overview"
  | "behavior"
  | "performance"
  | "clicks"
  | "special-events"
  | "friction"
  | "heatmap"
  | "funnel"
  | "users"
  | "events"
  | "setup"
  | "settings";

interface Props {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  mobileOpen?: boolean;
  onMobileClose?: () => void;
}

const PRESERVED_PARAMS = [
  "appId",
  "range",
  "country",
  "browser",
  "os",
  "device",
  "utmSource",
  "path",
  "referrer",
  "eventName",
] as const;

export interface NavItemConfig {
  id: TabId;
  label: string;
  icon: CoreIconName;
  href: string;
  description: string;
}

export interface NavSection {
  title: string;
  items: NavItemConfig[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Intelligence",
    items: [
      {
        id: "overview",
        label: "Overview",
        icon: "overview",
        href: "/overview",
        description: "Traffic, devices & goals",
      },
      {
        id: "behavior",
        label: "Behavior & Flows",
        icon: "behavior",
        href: "/behavior",
        description: "Journeys, cohorts & scroll",
      },
      {
        id: "performance",
        label: "Vitals & Health",
        icon: "speed",
        href: "/performance",
        description: "Web Vitals, forms & errors",
      },
      {
        id: "special-events",
        label: "Special Events",
        icon: "autoAwesome",
        href: "/special-events",
        description: "Custom actions & goals",
      },
    ],
  },
  {
    title: "Interactions",
    items: [
      {
        id: "clicks",
        label: "Click Tracking",
        icon: "click",
        href: "/clicks",
        description: "Elements & outbound links",
      },
      {
        id: "friction",
        label: "Friction Signals",
        icon: "warning",
        href: "/friction",
        description: "Rage & dead click diagnostics",
      },
      {
        id: "heatmap",
        label: "Click Heatmap",
        icon: "heatmap",
        href: "/heatmap",
        description: "Spatial density map",
      },
      {
        id: "funnel",
        label: "Funnel Builder",
        icon: "funnel",
        href: "/funnel",
        description: "Step conversion analysis",
      },
    ],
  },
  {
    title: "Audience & Project",
    items: [
      {
        id: "users",
        label: "Users & Visitors",
        icon: "users",
        href: "/users",
        description: "Sessions & user timelines",
      },
      {
        id: "events",
        label: "Live Stream",
        icon: "activity",
        href: "/events",
        description: "Real-time event feed",
      },
      {
        id: "settings",
        label: "Settings",
        icon: "settings",
        href: "/settings",
        description: "Project, team access, SDK & account",
      },
    ],
  },
];

export const ALL_NAV_ITEMS = NAV_SECTIONS.flatMap((section) => section.items);

export function DashboardSidebar({
  mobileOpen = false,
  onMobileClose,
}: Props) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedAppId } = useDashboardContext();

  const preservedQuery = useMemo(() => {
    const params = new URLSearchParams();
    for (const key of PRESERVED_PARAMS) {
      const value =
        key === "appId"
          ? selectedAppId || searchParams.get(key)
          : searchParams.get(key);
      if (value) params.set(key, value);
    }
    return params.toString();
  }, [searchParams, selectedAppId]);

  const drawerContent = (
    <Box sx={{ display: "flex", flexDirection: "column", height: "100%" }}>
      <Stack
        direction="row"
        sx={{
          height: 64,
          px: 2.25,
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <Box
          component={Link}
          href={preservedQuery ? `/overview?${preservedQuery}` : "/overview"}
          onClick={onMobileClose}
          sx={{ textDecoration: "none", display: "inline-flex" }}
        >
          <BrandWordmark />
        </Box>
        {onMobileClose ? (
          <CoreIconButton
            icon="close"
            size="small"
            aria-label="Close navigation menu"
            onClick={onMobileClose}
            sx={{ display: { lg: "none" } }}
          />
        ) : null}
      </Stack>

      <Divider />

      <Box sx={{ flex: 1, overflowY: "auto", px: 1.5, py: 1.5 }}>
        {NAV_SECTIONS.map((section) => (
          <List
            key={section.title}
            dense
            disablePadding
            subheader={
              <ListSubheader disableSticky sx={{ px: 1.25, pt: 1 }}>
                {section.title}
              </ListSubheader>
            }
            sx={{ mb: 1 }}
          >
            {section.items.map((tab) => {
              const isActive = pathname === tab.href;
              const href = preservedQuery
                ? `${tab.href}?${preservedQuery}`
                : tab.href;

              return (
                <ListItemButton
                  key={tab.id}
                  component={Link}
                  href={href}
                  selected={isActive}
                  onClick={onMobileClose}
                  aria-current={isActive ? "page" : undefined}
                >
                  <ListItemIcon
                    sx={{
                      minWidth: 32,
                      color: isActive ? "primary.light" : "text.secondary",
                    }}
                  >
                    <CoreIcon name={tab.icon} size={18} />
                  </ListItemIcon>
                  <ListItemText
                    primary={tab.label}
                    slotProps={{
                      primary: {
                        variant: "body2",
                        noWrap: true,
                        sx: {
                          fontWeight: isActive ? 600 : 500,
                        },
                      },
                    }}
                  />
                </ListItemButton>
              );
            })}
          </List>
        ))}
      </Box>

      <Divider />
      <Box sx={{ px: 2, py: 1.5 }}>
        <CoreChip
          size="small"
          variant="outlined"
          color="success"
          icon={<CoreIcon name="checkCircle" size="inherit" />}
          label="Ingestion active"
        />
      </Box>
    </Box>
  );

  return (
    <>
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={onMobileClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", lg: "none" },
          "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH },
        }}
      >
        {drawerContent}
      </Drawer>

      <Drawer
        variant="permanent"
        open
        sx={{
          display: { xs: "none", lg: "block" },
          "& .MuiDrawer-paper": { width: SIDEBAR_WIDTH },
        }}
      >
        {drawerContent}
      </Drawer>
    </>
  );
}
