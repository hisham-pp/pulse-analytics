"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { createClient } from "@/lib/supabase/client";
import { PROJECT_ROLE_META } from "@/lib/project-roles";
import { MUTED_BADGE_STYLES } from "@/components/theme/mutedColors";
import type { AnalyticsApp, ProjectRole } from "@/lib/types";
import {
  CoreAlert,
  CoreButton,
  CoreChip,
  CoreCode,
  CoreDialog,
  CoreIcon,
  CoreSectionCard,
  CoreSpinner,
  CoreText,
  CoreTextField,
} from "@/components/core";
import { useAppDispatch } from "@/store/hooks";
import { analyticsApi } from "@/store/services/analyticsApi";

interface AuthProfile {
  id: string;
  email: string;
  lastSignInAt: string | null;
}

export function UserSettingsTab({
  currentApp,
  currentUserRole,
}: {
  currentApp: AnalyticsApp | null;
  currentUserRole: ProjectRole;
}) {
  const router = useRouter();
  const dispatch = useAppDispatch();

  const [profile, setProfile] = useState<AuthProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    supabase.auth
      .getUser()
      .then(({ data }) => {
        if (!active) return;
        if (data.user) {
          setProfile({
            id: data.user.id,
            email: data.user.email ?? "Signed-in user",
            lastSignInAt: data.user.last_sign_in_at ?? null,
          });
        }
      })
      .finally(() => {
        if (active) setLoadingProfile(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        setSignOutError(error.message);
        setSigningOut(false);
        return;
      }
      dispatch(analyticsApi.util.resetApiState());
      router.push("/login");
      router.refresh();
    } catch (err) {
      setSignOutError(
        err instanceof Error ? err.message : "Failed to sign out.",
      );
      setSigningOut(false);
    }
  }

  async function handleDeleteAccount() {
    if (confirmText.trim() !== "DELETE") return;
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/account", { method: "DELETE" });
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setDeleteError(body.error || "Failed to delete account.");
        setDeletingAccount(false);
        return;
      }
      dispatch(analyticsApi.util.resetApiState());
      setDeleteDialogOpen(false);
      router.push("/login");
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete account.",
      );
      setDeletingAccount(false);
    }
  }

  const roleMeta = PROJECT_ROLE_META[currentUserRole];

  return (
    <Stack spacing={3}>
      <CoreSectionCard
        title="Account Profile"
        subtitle="Your authenticated session details and active project access."
      >
        {loadingProfile ? (
          <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", py: 1 }}>
            <CoreSpinner size={18} />
            <CoreText variant="body2" tone="secondary">
              Loading account details...
            </CoreText>
          </Stack>
        ) : (
          <Stack spacing={2}>
            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={2}
              sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}
            >
              <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
                <Box
                  sx={{
                    width: 40,
                    height: 40,
                    borderRadius: "8px",
                    bgcolor: MUTED_BADGE_STYLES.primary.bgcolor,
                    border: `1px solid ${MUTED_BADGE_STYLES.primary.borderColor}`,
                    color: MUTED_BADGE_STYLES.primary.color,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CoreIcon name="user" size={20} />
                </Box>
                <Box>
                  <CoreText variant="subtitle2">
                    {profile?.email ?? "Authenticated session"}
                  </CoreText>
                  {profile?.id ? (
                    <CoreText variant="caption" tone="secondary" mono sx={{ display: "block", mt: 0.25 }}>
                      User ID: {profile.id}
                    </CoreText>
                  ) : null}
                </Box>
              </Stack>

              {currentApp ? (
                <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                  <CoreText variant="caption" tone="secondary">
                    Role in {currentApp.name}:
                  </CoreText>
                  <CoreChip
                    variant="outlined"
                    color={roleMeta.chipColor}
                    label={roleMeta.label}
                  />
                </Stack>
              ) : null}
            </Stack>

            {profile?.lastSignInAt ? (
              <Box>
                <CoreText variant="caption" tone="secondary" sx={{ mr: 1 }}>
                  Last sign-in:
                </CoreText>
                <CoreCode tone="info">
                  {new Date(profile.lastSignInAt).toLocaleString()}
                </CoreCode>
              </Box>
            ) : null}
          </Stack>
        )}
      </CoreSectionCard>

      <CoreSectionCard
        title="Session & Sign Out"
        subtitle="End your current Pulse Analytics session on this device."
      >
        <Stack spacing={2}>
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}
          >
            <Box>
              <CoreText variant="body2" sx={{ fontWeight: 600 }}>
                Log out of Pulse Analytics
              </CoreText>
              <CoreText variant="caption" tone="secondary" sx={{ display: "block", mt: 0.25 }}>
                Clears your local authentication cookies and cached dashboard telemetry state.
              </CoreText>
            </Box>

            <CoreButton
              type="button"
              variant="outlined"
              color="warning"
              startIconName="logout"
              disabled={signingOut}
              onClick={() => void handleSignOut()}
              sx={{ flexShrink: 0 }}
            >
              {signingOut ? "Logging out..." : "Log Out"}
            </CoreButton>
          </Stack>

          {signOutError ? <CoreAlert severity="error">{signOutError}</CoreAlert> : null}
        </Stack>
      </CoreSectionCard>

      <CoreSectionCard
        title="Delete Account"
        subtitle="Permanently remove your user account and all projects you own."
      >
        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={2}
          sx={{ alignItems: { xs: "flex-start", sm: "center" }, justifyContent: "space-between" }}
        >
          <Box>
            <CoreText variant="body2" sx={{ fontWeight: 600 }}>
              Permanently delete your account
            </CoreText>
            <CoreText variant="caption" tone="secondary" sx={{ display: "block", mt: 0.25 }}>
              Deletes your login, removes team memberships, and deletes all projects you own along with their telemetry data.
            </CoreText>
          </Box>

          <CoreButton
            type="button"
            variant="outlined"
            color="error"
            startIconName="trash"
            onClick={() => {
              setConfirmText("");
              setDeleteError(null);
              setDeleteDialogOpen(true);
            }}
            sx={{ flexShrink: 0 }}
          >
            Delete Account
          </CoreButton>
        </Stack>
      </CoreSectionCard>

      <CoreDialog
        open={deleteDialogOpen}
        onClose={() => {
          if (!deletingAccount) setDeleteDialogOpen(false);
        }}
        title="Delete your account?"
        maxWidth="xs"
        actions={
          <>
            <CoreButton
              type="button"
              variant="outlined"
              disabled={deletingAccount}
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </CoreButton>
            <CoreButton
              type="button"
              variant="contained"
              color="error"
              disabled={deletingAccount || confirmText.trim() !== "DELETE"}
              onClick={() => void handleDeleteAccount()}
            >
              {deletingAccount ? "Deleting..." : "Delete Account"}
            </CoreButton>
          </>
        }
      >
        <Stack spacing={2}>
          <CoreText variant="body2" tone="secondary">
            This permanently deletes{" "}
            <Box component="strong" sx={{ color: "text.primary" }}>
              {profile?.email ?? "your account"}
            </Box>{" "}
            and all projects you own. This action cannot be undone.
          </CoreText>

          <CoreTextField
            id="confirm-delete-account"
            name="confirmDelete"
            label='Type "DELETE" to confirm'
            fullWidth
            size="medium"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="DELETE"
            slotProps={{
              htmlInput: {
                autoComplete: "off",
                spellCheck: false,
              },
            }}
          />

          {deleteError ? <CoreAlert severity="error">{deleteError}</CoreAlert> : null}
        </Stack>
      </CoreDialog>
    </Stack>
  );
}
