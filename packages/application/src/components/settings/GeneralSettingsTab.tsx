"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { saveSelectedAppId } from "@/hooks/useDashboardContext";
import { canDeleteProject, canEditProject } from "@/lib/project-roles";
import type { AnalyticsApp, ProjectRole } from "@/lib/types";
import {
  CoreAlert,
  CoreBox,
  CoreButton,
  CoreChip,
  CoreCode,
  CoreDialog,
  CoreEmptyState,
  CoreIcon,
  CorePaper,
  CoreSectionCard,
  CoreStack,
  CoreText,
  CoreTextField,
} from "@/components/core";
import {
  extractApiErrorMessage,
  useDeleteAppMutation,
  useUpdateAppMutation,
} from "@/store/services/analyticsApi";

function parseOriginsInput(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export function GeneralSettingsTab({
  currentApp,
  apps,
  currentUserRole,
}: {
  currentApp: AnalyticsApp | null;
  apps: AnalyticsApp[];
  currentUserRole: ProjectRole;
}) {
  const router = useRouter();
  const headingId = useId();
  const appNameId = useId();
  const originsId = useId();
  const originsHintId = useId();

  const [updateApp, { isLoading: saving }] = useUpdateAppMutation();
  const [deleteApp, { isLoading: deleting }] = useDeleteAppMutation();

  const [syncedAppId, setSyncedAppId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [allowedOriginsRaw, setAllowedOriginsRaw] = useState("");
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const canEdit = canEditProject(currentUserRole);
  const canDelete = canDeleteProject(currentUserRole);

  useEffect(() => {
    if (!currentApp) return;
    if (syncedAppId !== currentApp.id) {
      setSyncedAppId(currentApp.id);
      setProjectName(currentApp.name);
      setAllowedOriginsRaw((currentApp.allowed_origins ?? []).join("\n"));
      setFeedback(null);
      setDeleteError(null);
    }
  }, [currentApp, syncedAppId]);

  if (!currentApp) {
    return (
      <CoreSectionCard>
        <CoreEmptyState
          icon={<CoreIcon name="settings" size={32} />}
          title="No project selected"
          description="Select or register a project in the top bar to configure its general settings."
        />
      </CoreSectionCard>
    );
  }

  async function handleSave(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentApp || !canEdit) return;
    setFeedback(null);

    const trimmedName = projectName.trim();
    if (!trimmedName) {
      setFeedback({ type: "error", text: "Project name cannot be empty." });
      return;
    }

    try {
      const updated = await updateApp({
        id: currentApp.id,
        name: trimmedName,
        allowedOrigins: parseOriginsInput(allowedOriginsRaw),
      }).unwrap();

      setProjectName(updated.name);
      setAllowedOriginsRaw((updated.allowed_origins ?? []).join("\n"));
      setFeedback({ type: "success", text: "Project settings updated." });
    } catch (err) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "Failed to update project settings."),
      });
    }
  }

  async function handleConfirmDelete() {
    if (!currentApp || !canDelete) return;
    setDeleteError(null);

    try {
      await deleteApp(currentApp.id).unwrap();
      setConfirmDeleteOpen(false);
      const nextApp = apps.find((a) => a.id !== currentApp.id);
      saveSelectedAppId(nextApp?.id ?? "");
      router.replace(nextApp ? `/settings?appId=${nextApp.id}` : "/overview");
    } catch (err) {
      setDeleteError(
        extractApiErrorMessage(err, "Failed to delete project."),
      );
    }
  }

  return (
    <CoreStack spacing={3}>
      <CoreSectionCard
        title="Project Configuration"
        subtitle={
          canEdit
            ? "Update project display name and allowed ingestion origins."
            : "Read-only view of project settings."
        }
        action={
          <CoreChip
            variant="outlined"
            color={canEdit ? "primary" : "default"}
            label={canEdit ? "Editable" : "Read-only"}
          />
        }
      >
        <CoreBox
          component="form"
          method="POST"
          onSubmit={handleSave}
          aria-labelledby={headingId}
          sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
        >
          <span id={headingId} className="visually-hidden">
            Project configuration
          </span>

          <CoreBox
            sx={{
              display: "grid",
              gap: 2,
              gridTemplateColumns: {
                xs: "1fr",
                md: "minmax(220px, 0.85fr) minmax(0, 1.35fr)",
              },
              alignItems: "center",
            }}
          >
            <CoreTextField
              id={appNameId}
              name="projectName"
              label="Project Name"
              required
              fullWidth
              size="small"
              disabled={!canEdit}
              value={projectName}
              onChange={(e) => {
                setProjectName(e.target.value);
                setFeedback(null);
              }}
            />

            <CorePaper
              variant="outlined"
              sx={{
                minHeight: 40,
                px: 1.5,
                py: 0.75,
                borderRadius: "6px",
                bgcolor: "background.default",
                display: "flex",
                alignItems: "center",
                gap: 1.25,
                minWidth: 0,
              }}
            >
              <CoreText
                variant="caption"
                tone="secondary"
                sx={{ flexShrink: 0, fontWeight: 500 }}
              >
                Project Slug / App Key
              </CoreText>
              <CoreBox sx={{ flexShrink: 0 }}>
                <CoreCode tone="accent">{currentApp.slug}</CoreCode>
              </CoreBox>
              <CoreText
                variant="caption"
                tone="secondary"
                mono
                truncate
                sx={{ ml: "auto", minWidth: 0 }}
              >
                ID: {currentApp.id}
              </CoreText>
            </CorePaper>
          </CoreBox>

          <CoreBox>
            <CoreTextField
              id={originsId}
              name="allowedOrigins"
              label="Allowed Origins (optional)"
              multiline
              minRows={2}
              fullWidth
              size="small"
              disabled={!canEdit}
              value={allowedOriginsRaw}
              onChange={(e) => {
                setAllowedOriginsRaw(e.target.value);
                setFeedback(null);
              }}
              placeholder="https://app.example.com"
              slotProps={{
                htmlInput: {
                  "aria-describedby": originsHintId,
                  spellCheck: false,
                  style: { fontFamily: "ui-monospace, monospace", fontSize: "0.8125rem" },
                },
              }}
            />
            <CoreText
              id={originsHintId}
              variant="caption"
              tone="secondary"
              sx={{ display: "block", mt: 0.75 }}
            >
              One origin per line (or comma-separated). Leave blank to allow telemetry from any origin.
            </CoreText>
          </CoreBox>

          {feedback ? (
            <CoreAlert severity={feedback.type}>{feedback.text}</CoreAlert>
          ) : null}

          {canEdit ? (
            <CoreBox sx={{ display: "flex", justifyContent: "flex-end" }}>
              <CoreButton
                type="submit"
                variant="contained"
                startIconName="save"
                disabled={saving}
              >
                {saving ? "Saving..." : "Save Changes"}
              </CoreButton>
            </CoreBox>
          ) : null}
        </CoreBox>
      </CoreSectionCard>

      {canDelete ? (
        <CoreSectionCard
          title="Danger Zone"
          subtitle="Permanent destructive actions for this project."
        >
          <CoreStack
            direction={{ xs: "column", sm: "row" }}
            spacing={2}
            alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between"
          >
            <CoreBox>
              <CoreText variant="body2" sx={{ fontWeight: 600 }}>
                Delete {currentApp.name}
              </CoreText>
              <CoreText variant="caption" tone="secondary" sx={{ display: "block", mt: 0.25 }}>
                Permanently deletes this project along with all recorded sessions, events, and funnels.
              </CoreText>
            </CoreBox>
            <CoreButton
              type="button"
              variant="outlined"
              color="error"
              startIconName="trash"
              onClick={() => setConfirmDeleteOpen(true)}
              sx={{ flexShrink: 0 }}
            >
              Delete Project
            </CoreButton>
          </CoreStack>
        </CoreSectionCard>
      ) : null}

      <CoreDialog
        open={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={`Delete "${currentApp.name}"?`}
        maxWidth="xs"
        actions={
          <>
            <CoreButton
              type="button"
              variant="outlined"
              onClick={() => setConfirmDeleteOpen(false)}
            >
              Cancel
            </CoreButton>
            <CoreButton
              type="button"
              variant="contained"
              color="error"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? "Deleting..." : "Delete Project"}
            </CoreButton>
          </>
        }
      >
        <CoreStack spacing={1.5}>
          <CoreText variant="body2" tone="secondary">
            This permanently removes the project and all recorded telemetry events,
            sessions, and special event configurations. This action cannot be undone.
          </CoreText>
          {deleteError ? <CoreAlert severity="error">{deleteError}</CoreAlert> : null}
        </CoreStack>
      </CoreDialog>
    </CoreStack>
  );
}
