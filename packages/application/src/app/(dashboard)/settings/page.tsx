"use client";

import { useCallback, useMemo } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useDashboardContext } from "@/hooks/useDashboardContext";
import type { ProjectRole } from "@/lib/types";
import { GeneralSettingsTab } from "@/components/settings/GeneralSettingsTab";
import { SdkInstallationTab } from "@/components/settings/SdkInstallationTab";
import { TeamAccessTab } from "@/components/settings/TeamAccessTab";
import { UserSettingsTab } from "@/components/settings/UserSettingsTab";
import {
  CoreBox,
  CoreEmptyState,
  CoreSectionCard,
  CoreSpinner,
  CoreStack,
  CoreTabs,
  CoreText,
  type CoreTabOption,
} from "@/components/core";
import { useGetAppsQuery } from "@/store/services/analyticsApi";

type SettingsTabId = "general" | "team" | "sdk" | "account";

const VALID_TABS: ReadonlySet<string> = new Set([
  "general",
  "team",
  "sdk",
  "account",
]);

const SETTINGS_TAB_OPTIONS: readonly (CoreTabOption<SettingsTabId> & {
  label: string;
})[] = [
  { value: "general", label: "General", icon: "settings" },
  { value: "team", label: "Team & Access", icon: "groupAdd" },
  { value: "sdk", label: "SDK Installation", icon: "code" },
  { value: "account", label: "Account", icon: "user" },
];

export default function SettingsPage() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { selectedAppId } = useDashboardContext();

  const { data: apps = [], isLoading: loadingApps } = useGetAppsQuery();

  const currentApp = useMemo(
    () =>
      apps.find((a) => a.id === selectedAppId || a.slug === selectedAppId) ??
      null,
    [apps, selectedAppId],
  );

  const rawTab = searchParams.get("tab") ?? "general";
  const activeTab: SettingsTabId = VALID_TABS.has(rawTab)
    ? (rawTab as SettingsTabId)
    : "general";
  const activeTabLabel =
    SETTINGS_TAB_OPTIONS.find((t) => t.value === activeTab)?.label ?? "Settings";

  const handleTabChange = useCallback(
    (nextTab: SettingsTabId) => {
      const current = window.location.search.replace(/^\?/, "");
      const params = new URLSearchParams(current);
      if (nextTab === "general") {
        params.delete("tab");
      } else {
        params.set("tab", nextTab);
      }
      const next = params.toString();
      if (next !== current) {
        const nextUrl = next ? `${pathname}?${next}` : pathname;
        window.history.replaceState(null, "", nextUrl);
      }
    },
    [pathname],
  );

  const currentUserRole: ProjectRole = currentApp?.role ?? "viewer";

  if (loadingApps && apps.length === 0) {
    return (
      <CoreSectionCard>
        <CoreEmptyState
          icon={<CoreSpinner size={28} />}
          title="Loading settings..."
          description="Fetching project configuration and access permissions."
        />
      </CoreSectionCard>
    );
  }

  return (
    <CoreStack spacing={3}>
      <CoreStack
        direction={{ xs: "column", md: "row" }}
        spacing={2}
        alignItems={{ xs: "flex-start", md: "center" }}
        justifyContent="space-between"
      >
        <CoreBox>
          <CoreText variant="subtitle1" component="h2" sx={{ fontWeight: 600 }}>
            {currentApp ? `${currentApp.name} Settings` : "Settings"}
          </CoreText>
          <CoreText variant="caption" tone="secondary">
            Manage project configuration, team access, SDK installation snippets,
            and your account session.
          </CoreText>
        </CoreBox>

        <CoreTabs
          value={activeTab}
          options={SETTINGS_TAB_OPTIONS}
          onChange={handleTabChange}
          ariaLabel="Settings sections"
          variant="pill"
          size="medium"
        />
      </CoreStack>

      <CoreBox role="tabpanel" aria-label={activeTabLabel}>
        {activeTab === "general" ? (
          <GeneralSettingsTab
            currentApp={currentApp}
            apps={apps}
            currentUserRole={currentUserRole}
          />
        ) : activeTab === "team" ? (
          <TeamAccessTab currentApp={currentApp} apps={apps} />
        ) : activeTab === "sdk" ? (
          <SdkInstallationTab currentApp={currentApp} />
        ) : (
          <UserSettingsTab
            currentApp={currentApp}
            currentUserRole={currentUserRole}
          />
        )}
      </CoreBox>
    </CoreStack>
  );
}
