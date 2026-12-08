"use client";

import {
  useState,
  useEffect,
  useCallback,
  useMemo,
  FormEvent,
} from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import AppBar from "@mui/material/AppBar";
import Box from "@mui/material/Box";
import Container from "@mui/material/Container";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import type { AnalyticsApp, TimeRange } from "@/lib/types";
import { GlobalFilters, FilterState } from "@/components/GlobalFilters";
import {
  ALL_NAV_ITEMS,
  DashboardSidebar,
  SIDEBAR_WIDTH,
  type TabId,
} from "@/components/DashboardSidebar";
import { SessionTimelineDrawer } from "@/components/SessionTimelineDrawer";
import {
  DashboardAppProvider,
  replaceSearchParams,
  saveSelectedAppId,
  useSavedAppId,
} from "@/hooks/useDashboardContext";
import { CoreAutocomplete } from "@/components/core/CoreAutocomplete";
import {
  CoreButton,
  CoreIconButton,
  CoreToggleGroup,
} from "@/components/core/CoreButton";
import { CoreAlert, CoreSpinner } from "@/components/core/CoreFeedback";
import { CoreTextField } from "@/components/core/CoreInput";
import { CoreDialog } from "@/components/core/CoreOverlay";
import { useAppDispatch } from "@/store/hooks";
import {
  analyticsApi,
  extractApiErrorMessage,
  useCreateAppMutation,
  useExportAnalyticsMutation,
  useGetAppsQuery,
} from "@/store/services/analyticsApi";

interface Props {
  apps: AnalyticsApp[];
  userEmail: string;
  children: React.ReactNode;
}

const VALID_RANGES: ReadonlySet<string> = new Set(["24h", "7d", "30d", "90d"]);
const REDIRECT_ROUTES: ReadonlySet<string> = new Set(["/setup", "/team"]);
const RANGE_OPTIONS = [
  { value: "24h" as const, label: "24h" },
  { value: "7d" as const, label: "7d" },
  { value: "30d" as const, label: "30d" },
  { value: "90d" as const, label: "90d" },
];

export function DashboardLayoutClient({
  apps: initialApps,
  userEmail,
  children,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const { data: queriedApps } = useGetAppsQuery();
  const apps = queriedApps ?? initialApps;

  const [createApp, { isLoading: creatingApp }] = useCreateAppMutation();
  const [exportAnalytics] = useExportAnalyticsMutation();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showNewAppModal, setShowNewAppModal] = useState(false);
  const [newAppName, setNewAppName] = useState("");
  const [newAppSlug, setNewAppSlug] = useState("");
  const [appError, setAppError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const savedAppId = useSavedAppId();
  const urlAppId = searchParams.get("appId") || "";
  const hasValidUrlApp = Boolean(
    urlAppId && apps.some((a) => a.id === urlAppId),
  );
  const isResolvingApp =
    apps.length > 0 && !hasValidUrlApp && savedAppId === undefined;

  const selectedAppId = useMemo(() => {
    if (hasValidUrlApp) {
      return urlAppId;
    }
    if (savedAppId === undefined) {
      return "";
    }
    if (savedAppId && apps.some((a) => a.id === savedAppId)) {
      return savedAppId;
    }
    return apps[0]?.id || "";
  }, [apps, hasValidUrlApp, urlAppId, savedAppId]);

  const rawRange = searchParams.get("range") || "7d";
  const range: TimeRange = VALID_RANGES.has(rawRange)
    ? (rawRange as TimeRange)
    : "7d";

  const country = searchParams.get("country");
  const browser = searchParams.get("browser");
  const os = searchParams.get("os");
  const device = searchParams.get("device");
  const utmSource = searchParams.get("utmSource");
  const pathFilter = searchParams.get("path");
  const referrer = searchParams.get("referrer");
  const eventNameFilter = searchParams.get("eventName");
  const eventTypeFilter = searchParams.get("eventType");

  const filters = useMemo<FilterState>(
    () => ({
      country,
      browser,
      os,
      device,
      utmSource,
      path: pathFilter,
      referrer,
      eventName: eventNameFilter,
      eventType: eventTypeFilter,
    }),
    [
      country,
      browser,
      os,
      device,
      utmSource,
      pathFilter,
      referrer,
      eventNameFilter,
      eventTypeFilter,
    ],
  );

  const drawerVisitor = searchParams.get("visitor");
  const drawerSession = searchParams.get("session");

  const activeNav = useMemo(
    () =>
      ALL_NAV_ITEMS.find((item) => item.href === pathname) ?? ALL_NAV_ITEMS[0],
    [pathname],
  );

  useEffect(() => {
    document.title = `${activeNav.label} | Pulse Analytics`;
  }, [activeNav.label]);

  const replaceParams = useCallback(
    (mutate: (params: URLSearchParams) => void) => {
      replaceSearchParams(pathname, selectedAppId, mutate);
    },
    [pathname, selectedAppId],
  );

  useEffect(() => {
    if (isResolvingApp) return;
    if (selectedAppId) {
      saveSelectedAppId(selectedAppId);
    } else if (apps.length === 0 && savedAppId) {
      saveSelectedAppId("");
    }
  }, [isResolvingApp, selectedAppId, apps.length, savedAppId]);

  // Use router.replace instead of window.history.replaceState on initial mount:
  // child useEffects run before Next.js AppRouter's effect patches replaceState,
  // so calling history.replaceState here would update the URL bar without
  // updating useSearchParams().
  useEffect(() => {
    if (isResolvingApp || !selectedAppId || urlAppId === selectedAppId) return;
    if (REDIRECT_ROUTES.has(pathname)) return;
    const current = searchParams.toString();
    const params = new URLSearchParams(current);
    params.set("appId", selectedAppId);
    const next = params.toString();
    if (next !== current) {
      router.replace(`${pathname}?${next}`, { scroll: false });
    }
  }, [isResolvingApp, selectedAppId, urlAppId, pathname, searchParams, router]);

  const selectedApp = apps.find((a) => a.id === selectedAppId) ?? null;

  const handleAppChange = useCallback(
    (appId: string) => {
      saveSelectedAppId(appId);
      replaceParams((params) => {
        params.set("appId", appId);
        params.delete("country");
        params.delete("browser");
        params.delete("os");
        params.delete("device");
        params.delete("utmSource");
        params.delete("path");
        params.delete("referrer");
        params.delete("eventName");
        params.delete("eventType");
      });
    },
    [replaceParams],
  );

  const handleRangeChange = useCallback(
    (newRange: TimeRange) => {
      replaceParams((params) => {
        if (newRange === "7d") {
          params.delete("range");
        } else {
          params.set("range", newRange);
        }
      });
    },
    [replaceParams],
  );

  const handleFiltersChange = useCallback(
    (nextFilters: FilterState) => {
      replaceParams((params) => {
        const entries: Array<[keyof FilterState, string | null]> = [
          ["country", nextFilters.country],
          ["browser", nextFilters.browser],
          ["os", nextFilters.os],
          ["device", nextFilters.device],
          ["utmSource", nextFilters.utmSource],
          ["path", nextFilters.path],
          ["referrer", nextFilters.referrer],
          ["eventName", nextFilters.eventName ?? null],
          ["eventType", nextFilters.eventType ?? null],
        ];
        for (const [key, value] of entries) {
          if (value) {
            params.set(key, value);
          } else {
            params.delete(key);
          }
        }
      });
    },
    [replaceParams],
  );

  const handleCloseDrawer = useCallback(() => {
    replaceParams((params) => {
      params.delete("visitor");
      params.delete("session");
    });
  }, [replaceParams]);

  function handleManualRefresh() {
    setRefreshing(true);
    dispatch(
      analyticsApi.util.invalidateTags([
        "Apps",
        "Analytics",
        "Filters",
        "Journey",
        "SpecialEvents",
        "ProjectMembers",
      ]),
    );
    window.setTimeout(() => setRefreshing(false), 700);
  }

  async function handleCreateApp(e: FormEvent) {
    e.preventDefault();
    setAppError(null);

    try {
      const created = await createApp({
        name: newAppName,
        slug: newAppSlug || newAppName,
      }).unwrap();

      setNewAppName("");
      setNewAppSlug("");
      setShowNewAppModal(false);
      saveSelectedAppId(created.id);

      const params = new URLSearchParams(searchParams.toString());
      params.set("appId", created.id);
      params.set("tab", "sdk");
      router.push(`/settings?${params.toString()}`);
    } catch (err) {
      setAppError(extractApiErrorMessage(err, "Failed to create app"));
    }
  }

  return (
    <DashboardAppProvider appId={selectedAppId}>
      <Box
        sx={{
          display: "flex",
          minHeight: "100vh",
          bgcolor: "background.default",
          color: "text.primary",
        }}
      >
        <DashboardSidebar
          activeTab={(pathname.split("/")[1] as TabId) || "overview"}
          onTabChange={(tab) =>
            router.push(
              selectedAppId
                ? `/${tab}?appId=${encodeURIComponent(selectedAppId)}`
                : `/${tab}`,
            )
          }
          mobileOpen={mobileNavOpen}
          onMobileClose={() => setMobileNavOpen(false)}
        />

      <Box
        sx={{
          flexGrow: 1,
          minWidth: 0,
          ml: { lg: `${SIDEBAR_WIDTH}px` },
          display: "flex",
          flexDirection: "column",
        }}
      >
        <AppBar position="sticky">
          <Toolbar
            sx={{
              maxWidth: 1536,
              width: "100%",
              mx: "auto",
              px: { xs: 2, sm: 3 },
              py: 1.25,
              minHeight: { xs: 56, sm: 64 },
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: 1.5,
            }}
          >
            <Stack
              direction="row"
              spacing={1.5}
              sx={{ alignItems: "center", minWidth: 0 }}
            >
              <CoreIconButton
                icon="menu"
                size="small"
                aria-label="Open navigation menu"
                aria-expanded={mobileNavOpen}
                onClick={() => setMobileNavOpen(true)}
                sx={{
                  display: { lg: "none" },
                  border: "1px solid",
                  borderColor: "divider",
                }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography variant="h6" component="h1" noWrap>
                  {activeNav.label}
                </Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  noWrap
                  sx={{ display: "block" }}
                >
                  {activeNav.description} · {userEmail}
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={1}
              sx={{
                alignItems: "center",
                flexWrap: "wrap",
                width: { xs: "100%", md: "auto" },
              }}
            >
              <Box sx={{ width: { xs: "100%", sm: 230 } }}>
                <CoreAutocomplete
                  inputId="header-project-selector"
                  inputName="selectedProject"
                  ariaLabel="Select project"
                  value={apps.find((a) => a.id === selectedAppId) || null}
                  onChange={(_, newValue) => {
                    if (newValue) {
                      handleAppChange(newValue.id);
                    }
                  }}
                  options={apps}
                  getOptionLabel={(option) =>
                    typeof option === "string"
                      ? option
                      : `${option.name} (${option.slug})`
                  }
                  disableClearable={apps.length > 0}
                  noOptionsText="No apps yet"
                  placeholder={apps.length > 0 ? "Select app" : "Select or add app"}
                  dropdownAction={{
                    label: "Add New App",
                    onClick: () => setShowNewAppModal(true),
                  }}
                  sx={{ "& .MuiOutlinedInput-root": { minHeight: 36, height: 36 } }}
                />
              </Box>

              <CoreToggleGroup
                value={range}
                options={RANGE_OPTIONS}
                onChange={handleRangeChange}
                ariaLabel="Time range"
              />

              <CoreIconButton
                icon="refresh"
                size="small"
                spin={refreshing}
                aria-label="Refresh analytics"
                title="Refresh analytics"
                onClick={handleManualRefresh}
                sx={{
                  width: 36,
                  height: 36,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              />
            </Stack>
          </Toolbar>
        </AppBar>

        <Container
          component="main"
          maxWidth="xl"
          sx={{ py: 3, px: { xs: 2, sm: 3 }, flex: 1 }}
        >
          {apps.length > 0 &&
            selectedApp &&
            pathname !== "/team" &&
            pathname !== "/settings" && (
            <Box sx={{ mb: 3 }}>
              <GlobalFilters
                appId={selectedAppId}
                range={range}
                filters={filters}
                onFiltersChange={handleFiltersChange}
                onExport={async (format) => {
                  await exportAnalytics({
                    appId: selectedAppId,
                    range,
                    format,
                    country: filters.country,
                    browser: filters.browser,
                    os: filters.os,
                    device: filters.device,
                    utmSource: filters.utmSource,
                    path: filters.path,
                    referrer: filters.referrer,
                    eventName: filters.eventName,
                    eventType: filters.eventType,
                  }).unwrap();
                }}
              />
            </Box>
          )}

          {isResolvingApp ? (
            <Box sx={{ display: "flex", justifyContent: "center", py: 10 }}>
              <CoreSpinner size={28} />
            </Box>
          ) : (
            children
          )}
        </Container>
      </Box>

      {/* Register New App Dialog */}
      <CoreDialog
        open={showNewAppModal}
        onClose={() => setShowNewAppModal(false)}
        title="Register Application"
        subtitle="Create a new tracked project and generate its SDK snippet."
        maxWidth="xs"
        actions={
          <>
            <CoreButton
              variant="outlined"
              onClick={() => setShowNewAppModal(false)}
            >
              Cancel
            </CoreButton>
            <CoreButton
              type="submit"
              form="new-app-form"
              variant="contained"
              disabled={creatingApp}
            >
              {creatingApp ? "Creating..." : "Create App"}
            </CoreButton>
          </>
        }
      >
        <Box
          component="form"
          id="new-app-form"
          onSubmit={handleCreateApp}
          sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 0.5 }}
        >
          <CoreTextField
            id="app-name"
            name="appName"
            label="App Name"
            required
            fullWidth
            value={newAppName}
            onChange={(e) => {
              setNewAppName(e.target.value);
              if (!newAppSlug) {
                setNewAppSlug(
                  e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, ""),
                );
              }
            }}
            placeholder="GI Helper"
          />
          <CoreTextField
            id="app-slug"
            name="appSlug"
            label="App ID (slug)"
            required
            fullWidth
            value={newAppSlug}
            onChange={(e) => setNewAppSlug(e.target.value)}
            placeholder="gi-helper"
            slotProps={{
              htmlInput: {
                style: { fontFamily: "ui-monospace, monospace" },
              },
            }}
          />
          {appError ? <CoreAlert severity="error">{appError}</CoreAlert> : null}
        </Box>
      </CoreDialog>

      {/* Session Timeline Drawer */}
      <SessionTimelineDrawer
        visitorId={drawerVisitor}
        sessionId={drawerSession}
        appId={selectedAppId}
        onClose={handleCloseDrawer}
      />
    </Box>
    </DashboardAppProvider>
  );
}

export { DashboardLayoutClient as DashboardLayout };
