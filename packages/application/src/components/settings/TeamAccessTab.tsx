"use client";

import { useId, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { saveSelectedAppId } from "@/hooks/useDashboardContext";
import {
  canManageProjectMembers,
  INVITABLE_ROLE_OPTIONS,
  PROJECT_ROLE_META,
} from "@/lib/project-roles";
import type {
  AnalyticsApp,
  InvitableProjectRole,
  ProjectMemberItem,
  ProjectRole,
} from "@/lib/types";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import {
  CoreAlert,
  CoreBox,
  CoreButton,
  CoreChip,
  CoreDialog,
  CoreDrawer,
  CoreEmptyState,
  CoreIcon,
  CoreIconButton,
  CoreSectionCard,
  CoreSelect,
  CoreSpinner,
  CoreStack,
  CoreTable,
  CoreTableBody,
  CoreTableCell,
  CoreTableContainer,
  CoreTableHead,
  CoreTableRow,
  CoreText,
  CoreTooltip,
  type CoreSelectOption,
} from "@/components/core";
import {
  RoleBadge,
  RolePermissionsList,
} from "@/components/settings/RolePermissionsCard";
import { TeamInviteForm } from "@/components/settings/TeamInviteForm";
import {
  extractApiErrorMessage,
  useGetProjectMembersQuery,
  useRemoveProjectMemberMutation,
  useUpdateProjectMemberRoleMutation,
} from "@/store/services/analyticsApi";

export function TeamAccessTab({
  currentApp,
  apps,
}: {
  currentApp: AnalyticsApp | null;
  apps: AnalyticsApp[];
}) {
  if (!currentApp) {
    return (
      <CoreSectionCard>
        <CoreEmptyState
          icon={<CoreIcon name="groupAdd" size={32} />}
          title="No project selected"
          description="Select or register a project in the top bar to manage team members and roles."
        />
      </CoreSectionCard>
    );
  }

  return (
    <TeamAccessContent
      key={currentApp.id}
      currentApp={currentApp}
      apps={apps}
    />
  );
}

function TeamAccessContent({
  currentApp,
  apps,
}: {
  currentApp: AnalyticsApp;
  apps: AnalyticsApp[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tableCaptionId = useId();

  const {
    data: membersData,
    isLoading: loadingMembers,
    error: membersLoadError,
  } = useGetProjectMembersQuery(currentApp.id);

  const [updateMemberRole] = useUpdateProjectMemberRoleMutation();
  const [removeMember, { isLoading: removing }] =
    useRemoveProjectMemberMutation();

  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [memberActionError, setMemberActionError] = useState<string | null>(
    null,
  );
  const [pendingRemoval, setPendingRemoval] =
    useState<ProjectMemberItem | null>(null);
  const [inviteDrawerOpen, setInviteDrawerOpen] = useState(false);
  const [inviteFormKey, setInviteFormKey] = useState(0);
  const [permissionsDrawerOpen, setPermissionsDrawerOpen] = useState(false);

  const currentUserRole: ProjectRole =
    membersData?.currentUserRole ?? currentApp.role ?? "viewer";
  const currentUserId = membersData?.currentUserId ?? "";
  const canManageMembers = canManageProjectMembers(currentUserRole);
  const members = membersData?.members ?? [];

  const {
    page,
    pageSize,
    totalItems,
    paginatedItems: paginatedMembers,
    setPage,
    setPageSize,
  } = useClientPagination(members, 25);

  const roleSelectOptions: readonly CoreSelectOption[] = useMemo(
    () =>
      INVITABLE_ROLE_OPTIONS.map((opt) => ({
        value: opt.value,
        label: opt.label,
      })),
    [],
  );

  async function handleRoleChange(
    member: ProjectMemberItem,
    nextRole: InvitableProjectRole,
  ) {
    if (member.role === nextRole) return;
    setMemberActionError(null);
    setUpdatingMemberId(member.id);

    try {
      await updateMemberRole({
        appId: currentApp.id,
        memberId: member.id,
        role: nextRole,
      }).unwrap();
    } catch (err) {
      setMemberActionError(
        extractApiErrorMessage(err, `Failed to update role for ${member.email}.`),
      );
    } finally {
      setUpdatingMemberId(null);
    }
  }

  async function handleConfirmRemoval() {
    if (!pendingRemoval) return;
    const target = pendingRemoval;
    setMemberActionError(null);

    try {
      const res = await removeMember({
        appId: currentApp.id,
        memberId: target.id,
      }).unwrap();

      setPendingRemoval(null);

      if (res.leftProject) {
        const nextApp = apps.find((a) => a.id !== currentApp.id);
        saveSelectedAppId(nextApp?.id ?? "");
        const params = new URLSearchParams(searchParams.toString());
        params.delete("tab");
        if (nextApp) {
          params.set("appId", nextApp.id);
        } else {
          params.delete("appId");
        }
        const query = params.toString();
        router.push(query ? `/overview?${query}` : "/overview");
      }
    } catch (err) {
      setPendingRemoval(null);
      setMemberActionError(
        extractApiErrorMessage(err, `Failed to remove ${target.email}.`),
      );
    }
  }

  const isLeavingSelf = Boolean(
    pendingRemoval && pendingRemoval.userId === currentUserId,
  );

  return (
    <CoreStack spacing={3}>
      {!canManageMembers ? (
        <CoreAlert severity="info">
          Only project{" "}
          <CoreBox component="strong" sx={{ color: "text.primary" }}>
            Owners
          </CoreBox>{" "}
          and{" "}
          <CoreBox component="strong" sx={{ color: "text.primary" }}>
            Admins
          </CoreBox>{" "}
          can invite new collaborators or modify member roles.
        </CoreAlert>
      ) : null}

      <CoreSectionCard
        title="Project Members"
        subtitle={`${totalItems} ${totalItems === 1 ? "person has" : "people have"} access to ${currentApp.name}.`}
        action={
          <CoreStack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ flexWrap: "wrap" }}
          >
            <CoreStack direction="row" spacing={0.75} alignItems="center">
              <CoreText variant="caption" tone="secondary">
                Your role:
              </CoreText>
              <RoleBadge role={currentUserRole} />
            </CoreStack>

            <CoreTooltip title="Project roles & permissions">
              <CoreIconButton
                icon="info"
                size="small"
                aria-label="View project role and permission details"
                aria-expanded={permissionsDrawerOpen}
                onClick={() => setPermissionsDrawerOpen(true)}
                sx={{
                  width: 32,
                  height: 32,
                  border: "1px solid",
                  borderColor: "divider",
                }}
              />
            </CoreTooltip>

            {canManageMembers ? (
              <CoreButton
                type="button"
                variant="contained"
                size="small"
                startIconName="groupAdd"
                aria-expanded={inviteDrawerOpen}
                onClick={() => {
                  setInviteFormKey((prev) => prev + 1);
                  setInviteDrawerOpen(true);
                }}
              >
                Add User to Project
              </CoreButton>
            ) : null}
          </CoreStack>
        }
      >
        {memberActionError ? (
          <CoreAlert severity="error" sx={{ mb: 2 }}>
            {memberActionError}
          </CoreAlert>
        ) : null}

        {membersLoadError ? (
          <CoreAlert severity="error">
            {extractApiErrorMessage(
              membersLoadError,
              "Failed to load project members.",
            )}
          </CoreAlert>
        ) : loadingMembers && !membersData ? (
          <CoreStack
            direction="row"
            spacing={1.5}
            alignItems="center"
            justifyContent="center"
            sx={{ py: 4 }}
          >
            <CoreSpinner size={18} />
            <CoreText variant="body2" tone="secondary">
              Loading project members...
            </CoreText>
          </CoreStack>
        ) : members.length === 0 ? (
          <CoreEmptyState
            icon={<CoreIcon name="users" size={28} />}
            title="No project members"
            description="Invite a teammate above to grant access to this project."
          />
        ) : (
          <CoreBox
            sx={{
              border: "1px solid",
              borderColor: "divider",
              borderRadius: "6px",
              bgcolor: "background.default",
              overflow: "hidden",
            }}
          >
            <CoreTableContainer
              tabIndex={0}
              role="region"
              aria-labelledby={tableCaptionId}
              sx={{ border: 0, borderRadius: 0 }}
            >
              <CoreTable size="small" sx={{ minWidth: 640 }}>
                <caption id={tableCaptionId} className="visually-hidden">
                  Project members and assigned roles
                </caption>
                <CoreTableHead>
                  <CoreTableRow>
                    <CoreTableCell component="th" scope="col">
                      User
                    </CoreTableCell>
                    <CoreTableCell component="th" scope="col">
                      Role
                    </CoreTableCell>
                    <CoreTableCell component="th" scope="col">
                      Added By
                    </CoreTableCell>
                    <CoreTableCell component="th" scope="col">
                      Added On
                    </CoreTableCell>
                    <CoreTableCell component="th" scope="col" align="right">
                      Actions
                    </CoreTableCell>
                  </CoreTableRow>
                </CoreTableHead>
                <CoreTableBody>
                  {paginatedMembers.map((member) => {
                    const isSelf = member.userId === currentUserId;
                    const canEditRowRole =
                      canManageMembers && !member.isOwner;
                    const canRemoveRow =
                      !member.isOwner && (canManageMembers || isSelf);
                    const isUpdatingRow = updatingMemberId === member.id;

                    return (
                      <CoreTableRow key={member.id} hover>
                        <CoreTableCell component="th" scope="row">
                          <CoreStack
                            direction="row"
                            spacing={1}
                            alignItems="center"
                            sx={{ flexWrap: "wrap" }}
                          >
                            <CoreText variant="body2" sx={{ fontWeight: 500 }}>
                              {member.email}
                            </CoreText>
                            {isSelf ? (
                              <CoreChip
                                size="small"
                                variant="outlined"
                                label="You"
                              />
                            ) : null}
                          </CoreStack>
                        </CoreTableCell>
                        <CoreTableCell>
                          {canEditRowRole ? (
                            <CoreSelect
                              size="small"
                              minWidth={128}
                              value={member.role}
                              options={roleSelectOptions}
                              disabled={isUpdatingRow}
                              ariaLabel={`Role for ${member.email}`}
                              onChange={(nextRole) =>
                                void handleRoleChange(
                                  member,
                                  nextRole as InvitableProjectRole,
                                )
                              }
                            />
                          ) : (
                            <RoleBadge role={member.role} />
                          )}
                        </CoreTableCell>
                        <CoreTableCell>
                          <CoreText variant="body2" tone="secondary">
                            {member.isOwner
                              ? "Project creator"
                              : (member.invitedByEmail ?? "—")}
                          </CoreText>
                        </CoreTableCell>
                        <CoreTableCell>
                          <CoreText
                            variant="body2"
                            tone="secondary"
                            tabular
                            sx={{ whiteSpace: "nowrap" }}
                          >
                            {new Date(member.createdAt).toLocaleDateString()}
                          </CoreText>
                        </CoreTableCell>
                        <CoreTableCell align="right">
                          {canRemoveRow ? (
                            <CoreButton
                              type="button"
                              variant="outlined"
                              color="error"
                              size="small"
                              startIconName={isSelf ? "logout" : "trash"}
                              onClick={() => setPendingRemoval(member)}
                              aria-label={
                                isSelf
                                  ? `Leave ${currentApp.name}`
                                  : `Remove ${member.email} from project`
                              }
                            >
                              {isSelf ? "Leave" : "Remove"}
                            </CoreButton>
                          ) : (
                            <CoreText variant="caption" tone="secondary">
                              {member.isOwner ? "Protected" : "—"}
                            </CoreText>
                          )}
                        </CoreTableCell>
                      </CoreTableRow>
                    );
                  })}
                </CoreTableBody>
              </CoreTable>
            </CoreTableContainer>

            <TablePagination
              page={page}
              pageSize={pageSize}
              totalItems={totalItems}
              itemLabel="members"
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </CoreBox>
        )}
      </CoreSectionCard>

      <CoreDrawer
        open={canManageMembers && inviteDrawerOpen}
        onClose={() => setInviteDrawerOpen(false)}
        title="Add User to Project"
        subtitle={`Grant immediate access to ${currentApp.name} for an existing Pulse Analytics account.`}
        width={480}
      >
        <TeamInviteForm
          key={inviteFormKey}
          appId={currentApp.id}
          embedded
          onCancel={() => setInviteDrawerOpen(false)}
        />
      </CoreDrawer>

      <CoreDrawer
        open={permissionsDrawerOpen}
        onClose={() => setPermissionsDrawerOpen(false)}
        title="Project Roles & Permissions"
        subtitle="Database-enforced access levels across analytics, special events, and team settings."
        width={520}
      >
        <RolePermissionsList currentRole={currentUserRole} />
      </CoreDrawer>

      <CoreDialog
        open={Boolean(pendingRemoval)}
        onClose={() => {
          if (!removing) setPendingRemoval(null);
        }}
        title={isLeavingSelf ? "Leave project?" : "Remove team member?"}
        maxWidth="xs"
        actions={
          <>
            <CoreButton
              type="button"
              variant="outlined"
              autoFocus
              disabled={removing}
              onClick={() => setPendingRemoval(null)}
            >
              Cancel
            </CoreButton>
            <CoreButton
              type="button"
              variant="contained"
              color="error"
              disabled={removing}
              onClick={() => void handleConfirmRemoval()}
            >
              {removing
                ? isLeavingSelf
                  ? "Leaving..."
                  : "Removing..."
                : isLeavingSelf
                  ? "Leave Project"
                  : "Remove Member"}
            </CoreButton>
          </>
        }
      >
        {pendingRemoval ? (
          <CoreText variant="body2" tone="secondary">
            {isLeavingSelf ? (
              <>
                You will immediately lose{" "}
                <CoreBox component="strong" sx={{ color: "text.primary" }}>
                  {PROJECT_ROLE_META[pendingRemoval.role].label}
                </CoreBox>{" "}
                access to{" "}
                <CoreBox component="strong" sx={{ color: "text.primary" }}>
                  {currentApp.name}
                </CoreBox>
                . An Owner or Admin will need to add you again if you want
                access back.
              </>
            ) : (
              <>
                <CoreBox component="strong" sx={{ color: "text.primary" }}>
                  {pendingRemoval.email}
                </CoreBox>{" "}
                will immediately lose{" "}
                <CoreBox component="strong" sx={{ color: "text.primary" }}>
                  {PROJECT_ROLE_META[pendingRemoval.role].label}
                </CoreBox>{" "}
                access to{" "}
                <CoreBox component="strong" sx={{ color: "text.primary" }}>
                  {currentApp.name}
                </CoreBox>
                .
              </>
            )}
          </CoreText>
        ) : null}
      </CoreDialog>
    </CoreStack>
  );
}
