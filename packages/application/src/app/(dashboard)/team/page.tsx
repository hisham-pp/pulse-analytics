"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Crown,
  Loader2,
  LogOut,
  Save,
  Settings,
  Shield,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useDashboardContext } from "@/hooks/useDashboardContext";
import {
  canEditProject,
  canManageProjectMembers,
  INVITABLE_ROLE_OPTIONS,
  PROJECT_ROLE_META,
} from "@/lib/project-roles";
import type {
  InvitableProjectRole,
  ProjectMemberItem,
  ProjectRole,
} from "@/lib/types";
import {
  TablePagination,
  useClientPagination,
} from "@/components/TablePagination";
import {
  extractApiErrorMessage,
  useGetAppsQuery,
  useGetProjectMembersQuery,
  useInviteProjectMemberMutation,
  useRemoveProjectMemberMutation,
  useUpdateAppMutation,
  useUpdateProjectMemberRoleMutation,
} from "@/store/services/analyticsApi";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function RoleBadge({ role }: { role: ProjectRole }) {
  const meta = PROJECT_ROLE_META[role];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${meta.badgeClass}`}
    >
      {role === "owner" ? (
        <Crown className="h-3 w-3" aria-hidden="true" />
      ) : role === "admin" ? (
        <Shield className="h-3 w-3" aria-hidden="true" />
      ) : null}
      {meta.label}
    </span>
  );
}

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

export default function TeamAccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedAppId } = useDashboardContext();

  const { data: apps = [] } = useGetAppsQuery();
  const currentApp = useMemo(
    () => apps.find((a) => a.id === selectedAppId) ?? null,
    [apps, selectedAppId],
  );

  const {
    data: membersData,
    isLoading: loadingMembers,
    error: membersLoadError,
  } = useGetProjectMembersQuery(selectedAppId, {
    skip: !selectedAppId,
  });

  const [inviteMember, { isLoading: inviting }] =
    useInviteProjectMemberMutation();
  const [updateMemberRole] = useUpdateProjectMemberRoleMutation();
  const [removeMember, { isLoading: removing }] =
    useRemoveProjectMemberMutation();
  const [updateApp, { isLoading: savingSettings }] = useUpdateAppMutation();

  const currentUserRole: ProjectRole =
    membersData?.currentUserRole ?? currentApp?.role ?? "viewer";
  const currentUserId = membersData?.currentUserId ?? "";
  const canManageMembers = canManageProjectMembers(currentUserRole);
  const canEditSettings = canEditProject(currentUserRole);

  const members = membersData?.members ?? [];

  const {
    page,
    pageSize,
    totalItems,
    paginatedItems: paginatedMembers,
    setPage,
    setPageSize,
  } = useClientPagination(members, 25);

  // Invite form state & accessible validation state
  const inviteHeadingId = useId();
  const emailInputId = useId();
  const emailHintId = useId();
  const emailErrorId = useId();
  const membersHeadingId = useId();
  const settingsHeadingId = useId();
  const appNameInputId = useId();
  const allowedOriginsInputId = useId();
  const allowedOriginsHintId = useId();
  const confirmTitleId = useId();

  const emailInputRef = useRef<HTMLInputElement>(null);
  const confirmDialogRef = useRef<HTMLDialogElement>(null);
  const cancelConfirmBtnRef = useRef<HTMLButtonElement>(null);
  const announceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InvitableProjectRole>("viewer");
  const [emailEdited, setEmailEdited] = useState(false);
  const [emailBlurred, setEmailBlurred] = useState(false);
  const [emailSubmitAttempted, setEmailSubmitAttempted] = useState(false);
  const [emailFallbackInvalid, setEmailFallbackInvalid] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const [inviteFeedback, setInviteFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);
  const [memberActionError, setMemberActionError] = useState<string | null>(
    null,
  );
  const [pendingRemoval, setPendingRemoval] =
    useState<ProjectMemberItem | null>(null);

  // Project settings state (sync when active project changes)
  const [settingsAppId, setSettingsAppId] = useState("");
  const [projectName, setProjectName] = useState("");
  const [allowedOriginsRaw, setAllowedOriginsRaw] = useState("");
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!currentApp) return;
    if (settingsAppId !== currentApp.id) {
      setSettingsAppId(currentApp.id);
      setProjectName(currentApp.name);
      setAllowedOriginsRaw((currentApp.allowed_origins ?? []).join("\n"));
      setSettingsFeedback(null);
      setMemberActionError(null);
      setInviteFeedback(null);
    }
  }, [currentApp, settingsAppId]);

  useEffect(() => {
    return () => {
      if (announceTimerRef.current) {
        clearTimeout(announceTimerRef.current);
      }
    };
  }, []);

  // Control native <dialog> for member removal / leave confirmation
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog) return;

    if (pendingRemoval && !dialog.open) {
      dialog.showModal();
      cancelConfirmBtnRef.current?.focus();
    } else if (!pendingRemoval && dialog.open) {
      dialog.close();
    }
  }, [pendingRemoval]);

  // Progressive-enhancement click-outside fallback when closedBy is unavailable
  useEffect(() => {
    const dialog = confirmDialogRef.current;
    if (!dialog || "closedBy" in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_PATTERN.test(trimmedEmail);
  const shouldShowEmailError =
    (emailSubmitAttempted || (emailEdited && emailBlurred)) && !isEmailValid;
  const emailValidationMessage = !trimmedEmail
    ? "Error: Enter the user's email address."
    : "Error: Enter an email address in the format you@example.com.";

  function schedulePoliteAnnouncement(text: string) {
    if (announceTimerRef.current) {
      clearTimeout(announceTimerRef.current);
    }
    setLiveAnnouncement("");
    announceTimerRef.current = setTimeout(() => {
      setLiveAnnouncement(text);
    }, 450);
  }

  function syncCustomValidity(rawValue: string) {
    const input = emailInputRef.current;
    if (!input) return;
    const trimmed = rawValue.trim();
    if (trimmed && !EMAIL_PATTERN.test(trimmed)) {
      input.setCustomValidity(
        "Enter an email address in the format you@example.com.",
      );
    } else {
      input.setCustomValidity("");
    }
  }

  function handleEmailBlur() {
    setEmailBlurred(true);
    if (!emailEdited) return;

    syncCustomValidity(email);

    if (!isEmailValid) {
      if (!CSS.supports("selector(:user-invalid)")) {
        setEmailFallbackInvalid(true);
      }
      schedulePoliteAnnouncement(`User email: ${emailValidationMessage}`);
    } else {
      setEmailFallbackInvalid(false);
      setLiveAnnouncement("");
    }
  }

  function handleEmailChange(nextValue: string) {
    setEmail(nextValue);
    setEmailEdited(true);
    setInviteFeedback(null);

    if (EMAIL_PATTERN.test(nextValue.trim())) {
      setEmailFallbackInvalid(false);
      setLiveAnnouncement("");
      emailInputRef.current?.setCustomValidity("");
    } else if (emailBlurred || emailSubmitAttempted) {
      syncCustomValidity(nextValue);
    }
  }

  async function handleInviteSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setInviteFeedback(null);
    setEmailSubmitAttempted(true);
    syncCustomValidity(email);

    if (!isEmailValid) {
      if (!CSS.supports("selector(:user-invalid)")) {
        setEmailFallbackInvalid(true);
      }
      emailInputRef.current?.focus();
      return;
    }

    if (!selectedAppId) return;

    try {
      const added = await inviteMember({
        appId: selectedAppId,
        email: trimmedEmail.toLowerCase(),
        role: inviteRole,
      }).unwrap();

      setEmail("");
      setEmailEdited(false);
      setEmailBlurred(false);
      setEmailSubmitAttempted(false);
      setEmailFallbackInvalid(false);
      setLiveAnnouncement("");
      setInviteFeedback({
        type: "success",
        text: `Added ${added.email} as ${PROJECT_ROLE_META[added.role].label}. They can now open this project immediately.`,
      });
    } catch (err) {
      setInviteFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "Failed to add user to project."),
      });
    }
  }

  async function handleRoleChange(
    member: ProjectMemberItem,
    nextRole: InvitableProjectRole,
  ) {
    if (member.role === nextRole) return;
    setMemberActionError(null);
    setUpdatingMemberId(member.id);

    try {
      await updateMemberRole({
        appId: selectedAppId,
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
    if (!pendingRemoval || !selectedAppId) return;
    const target = pendingRemoval;
    setMemberActionError(null);

    try {
      const res = await removeMember({
        appId: selectedAppId,
        memberId: target.id,
      }).unwrap();

      setPendingRemoval(null);

      if (res.leftProject) {
        const nextApp = apps.find((a) => a.id !== selectedAppId);
        const params = new URLSearchParams(searchParams.toString());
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

  async function handleSaveSettings(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!currentApp || !canEditSettings) return;
    setSettingsFeedback(null);

    const trimmedName = projectName.trim();
    if (!trimmedName) {
      setSettingsFeedback({
        type: "error",
        text: "Project name cannot be empty.",
      });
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
      setSettingsFeedback({
        type: "success",
        text: "Project settings updated.",
      });
    } catch (err) {
      setSettingsFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "Failed to update project settings."),
      });
    }
  }

  if (!selectedAppId) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <Users className="mx-auto mb-3 h-10 w-10 text-indigo-400" aria-hidden="true" />
        <h1 className="text-lg font-semibold text-white">
          No project selected
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Select or register a project to manage team members and roles.
        </p>
      </div>
    );
  }

  const isLeavingSelf = Boolean(
    pendingRemoval && pendingRemoval.userId === currentUserId,
  );

  return (
    <div className="space-y-6">
      <div aria-live="polite" className="visually-hidden">
        {liveAnnouncement}
      </div>

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Team &amp; Access
          </h1>
          <p className="mt-1 text-xs text-zinc-400">
            Manage collaborators and permissions for{" "}
            <span className="font-medium text-zinc-200">
              {currentApp?.name ?? "this project"}
            </span>
            .
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-zinc-800 bg-zinc-900/70 px-3 py-2 text-xs text-zinc-400">
          <span>Your role:</span>
          <RoleBadge role={currentUserRole} />
        </div>
      </div>

      {/* Invite User by Email (Owners and Admins) */}
      {canManageMembers ? (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/30">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h2
                id={inviteHeadingId}
                className="text-sm font-semibold text-white"
              >
                Invite User to Project
              </h2>
              <p className="text-xs text-zinc-400">
                Grant immediate access to an existing Pulse Analytics account by
                email address.
              </p>
            </div>
          </div>

          <form
            method="POST"
            onSubmit={handleInviteSubmit}
            noValidate
            aria-labelledby={inviteHeadingId}
            className="space-y-5"
          >
            <div>
              <label
                htmlFor={emailInputId}
                className="mb-1 block text-xs font-medium text-zinc-200"
              >
                User Email{" "}
                <span aria-hidden="true" className="text-rose-400">
                  *
                </span>
              </label>
              <span
                id={emailHintId}
                className="mb-2 block text-[11px] text-zinc-400"
              >
                Format: you@example.com — the user must already have a Pulse
                Analytics account.
              </span>
              <input
                ref={emailInputRef}
                id={emailInputId}
                name="email"
                type="email"
                required
                autoComplete="email"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="done"
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                onBlur={handleEmailBlur}
                aria-invalid={shouldShowEmailError ? "true" : "false"}
                aria-describedby={
                  shouldShowEmailError
                    ? `${emailHintId} ${emailErrorId}`
                    : emailHintId
                }
                placeholder="teammate@company.com"
                className={`team-email-input min-h-12 w-full max-w-lg rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-base text-white placeholder-zinc-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/25 ${
                  emailFallbackInvalid ? "user-invalid-fallback" : ""
                }`}
              />
              {shouldShowEmailError && (
                <p
                  id={emailErrorId}
                  className="mt-1.5 flex items-center gap-1.5 text-xs text-rose-400"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{emailValidationMessage}</span>
                </p>
              )}
            </div>

            <fieldset className="space-y-2.5">
              <legend className="text-xs font-medium text-zinc-200">
                Assign Role
              </legend>
              <div className="grid gap-3 sm:grid-cols-3">
                {INVITABLE_ROLE_OPTIONS.map((option) => {
                  const radioId = `${emailInputId}-role-${option.value}`;
                  const selected = inviteRole === option.value;
                  return (
                    <div
                      key={option.value}
                      className={`relative rounded-xl border p-3.5 transition ${
                        selected
                          ? "border-indigo-500/70 bg-indigo-500/10 ring-1 ring-indigo-500/30"
                          : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          id={radioId}
                          type="radio"
                          name="role"
                          value={option.value}
                          checked={selected}
                          onChange={() => setInviteRole(option.value)}
                          className="h-4 w-4 accent-indigo-500"
                        />
                        <label
                          htmlFor={radioId}
                          className="cursor-pointer text-xs font-semibold text-white"
                        >
                          {option.label}
                        </label>
                      </div>
                      <p className="mt-1.5 pl-6 text-[11px] leading-relaxed text-zinc-400">
                        {option.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </fieldset>

            {inviteFeedback && (
              <div
                role={inviteFeedback.type === "error" ? "alert" : "status"}
                className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                  inviteFeedback.type === "error"
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {inviteFeedback.type === "error" ? (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{inviteFeedback.text}</span>
              </div>
            )}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={inviting}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {inviting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Adding User...
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Add to Project
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-xs text-zinc-400">
          Only project <strong className="text-zinc-200">Owners</strong> and{" "}
          <strong className="text-zinc-200">Admins</strong> can invite new
          collaborators or modify member roles.
        </section>
      )}

      {/* Project Members Table */}
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id={membersHeadingId}
              className="text-sm font-semibold text-zinc-200"
            >
              Project Members
            </h2>
            <p className="mt-0.5 text-xs text-zinc-400">
              {totalItems} {totalItems === 1 ? "person has" : "people have"}{" "}
              access to this project.
            </p>
          </div>
        </div>

        {memberActionError && (
          <div
            role="alert"
            className="mb-4 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{memberActionError}</span>
          </div>
        )}

        {membersLoadError ? (
          <div
            role="alert"
            className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300"
          >
            {extractApiErrorMessage(
              membersLoadError,
              "Failed to load project members.",
            )}
          </div>
        ) : loadingMembers && !membersData ? (
          <p className="py-8 text-center text-xs text-zinc-500">
            Loading project members...
          </p>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby={membersHeadingId}
            className="team-table-wrapper overflow-x-auto"
          >
            <table className="team-members-table w-full border-collapse text-left text-xs">
              <caption className="visually-hidden">
                Project members and assigned roles
              </caption>
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400">
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    User
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Role
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Added By
                  </th>
                  <th scope="col" className="py-2.5 pr-4 font-medium">
                    Added On
                  </th>
                  <th scope="col" className="py-2.5 text-right font-medium">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {paginatedMembers.map((member) => {
                  const isSelf = member.userId === currentUserId;
                  const canEditRowRole = canManageMembers && !member.isOwner;
                  const canRemoveRow =
                    !member.isOwner && (canManageMembers || isSelf);
                  const isUpdatingRow = updatingMemberId === member.id;

                  return (
                    <tr key={member.id} className="hover:bg-zinc-800/30">
                      <th scope="row" className="py-3 pr-4 font-normal">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-medium text-zinc-100">
                            {member.email}
                          </span>
                          {isSelf && (
                            <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium text-zinc-300">
                              You
                            </span>
                          )}
                        </div>
                      </th>
                      <td data-label="Role" className="py-3 pr-4">
                        {canEditRowRole ? (
                          <select
                            aria-label={`Role for ${member.email}`}
                            value={member.role}
                            disabled={isUpdatingRow}
                            onChange={(e) =>
                              void handleRoleChange(
                                member,
                                e.target.value as InvitableProjectRole,
                              )
                            }
                            className="min-h-9 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1 text-xs font-medium text-zinc-100 outline-none focus:border-indigo-500 disabled:opacity-50"
                          >
                            {INVITABLE_ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <RoleBadge role={member.role} />
                        )}
                      </td>
                      <td data-label="Added By" className="py-3 pr-4 text-zinc-400">
                        {member.isOwner
                          ? "Project creator"
                          : member.invitedByEmail ?? "—"}
                      </td>
                      <td
                        data-label="Added On"
                        className="whitespace-nowrap py-3 pr-4 tabular-nums text-zinc-400"
                      >
                        {new Date(member.createdAt).toLocaleDateString()}
                      </td>
                      <td data-label="Actions" className="py-3 text-right">
                        {canRemoveRow ? (
                          <button
                            type="button"
                            onClick={() => setPendingRemoval(member)}
                            aria-label={
                              isSelf
                                ? `Leave ${currentApp?.name ?? "project"}`
                                : `Remove ${member.email} from project`
                            }
                            className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                          >
                            {isSelf ? (
                              <>
                                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                                Leave
                              </>
                            ) : (
                              <>
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Remove
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="text-[11px] text-zinc-500">
                            {member.isOwner ? "Protected" : "—"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {members.length > 0 && (
          <TablePagination
            page={page}
            pageSize={pageSize}
            totalItems={totalItems}
            itemLabel="members"
            onPageChange={setPage}
            onPageSizeChange={setPageSize}
          />
        )}
      </section>

      {/* Role Permissions Reference & Project Settings */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
          <h2 className="text-sm font-semibold text-zinc-200">
            Role Permissions
          </h2>
          <p className="mt-0.5 text-xs text-zinc-400">
            Database-enforced access levels across analytics, special events,
            and team settings.
          </p>

          <div className="mt-4 space-y-3">
            {(["owner", "admin", "editor", "viewer"] as const).map((roleKey) => {
              const meta = PROJECT_ROLE_META[roleKey];
              return (
                <div
                  key={roleKey}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <RoleBadge role={roleKey} />
                    <span className="text-[11px] text-zinc-400">
                      {meta.shortDescription}
                    </span>
                  </div>
                  <ul className="mt-2.5 flex flex-wrap gap-1.5">
                    {meta.capabilities.map((cap) => (
                      <li
                        key={cap}
                        className="rounded-md bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-300"
                      >
                        {cap}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2">
            <Settings className="h-4 w-4 text-zinc-400" aria-hidden="true" />
            <div>
              <h2
                id={settingsHeadingId}
                className="text-sm font-semibold text-zinc-200"
              >
                Project Settings
              </h2>
              <p className="text-xs text-zinc-400">
                {canEditSettings
                  ? "Owners, Admins, and Editors can update project name and allowed origins."
                  : "Read-only view of project settings."}
              </p>
            </div>
          </div>

          <form
            method="POST"
            onSubmit={handleSaveSettings}
            aria-labelledby={settingsHeadingId}
            className="space-y-4"
          >
            <div>
              <label
                htmlFor={appNameInputId}
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Project Name
              </label>
              <input
                id={appNameInputId}
                name="projectName"
                type="text"
                required
                disabled={!canEditSettings}
                value={projectName}
                onChange={(e) => {
                  setProjectName(e.target.value);
                  setSettingsFeedback(null);
                }}
                className="min-h-11 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor={allowedOriginsInputId}
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Allowed Origins (optional)
              </label>
              <span
                id={allowedOriginsHintId}
                className="mb-1.5 block text-[11px] text-zinc-400"
              >
                One origin per line (or comma-separated), e.g.{" "}
                <code className="text-indigo-300">https://example.com</code>.
                Leave blank to allow any origin.
              </span>
              <textarea
                id={allowedOriginsInputId}
                name="allowedOrigins"
                rows={3}
                disabled={!canEditSettings}
                aria-describedby={allowedOriginsHintId}
                value={allowedOriginsRaw}
                onChange={(e) => {
                  setAllowedOriginsRaw(e.target.value);
                  setSettingsFeedback(null);
                }}
                placeholder="https://app.example.com"
                className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            {settingsFeedback && (
              <div
                role={settingsFeedback.type === "error" ? "alert" : "status"}
                className={`rounded-lg border px-3 py-2 text-xs ${
                  settingsFeedback.type === "error"
                    ? "border-rose-500/30 bg-rose-500/10 text-rose-300"
                    : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                }`}
              >
                {settingsFeedback.text}
              </div>
            )}

            {canEditSettings && (
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-100 transition hover:bg-zinc-700 disabled:opacity-60"
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    Save Settings
                  </>
                )}
              </button>
            )}
          </form>
        </section>
      </div>

      {/* Confirmation Modal for Removing Member / Leaving Project */}
      <dialog
        ref={confirmDialogRef}
        aria-labelledby={confirmTitleId}
        {...({ closedby: "any" } as Record<string, unknown>)}
        onClose={() => {
          if (confirmDialogRef.current) {
            confirmDialogRef.current.returnValue = "";
          }
          setPendingRemoval(null);
        }}
        className="m-auto w-full max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-100 shadow-2xl open:flex open:flex-col"
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-4">
          <h1 id={confirmTitleId} className="text-base font-semibold text-white">
            {isLeavingSelf ? "Leave project?" : "Remove team member?"}
          </h1>
          <button
            type="button"
            onClick={() => confirmDialogRef.current?.close()}
            aria-label="Close confirmation dialog"
            className="min-h-9 min-w-9 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="px-6 py-4 text-xs leading-relaxed text-zinc-300">
          {pendingRemoval ? (
            isLeavingSelf ? (
              <p>
                You will immediately lose{" "}
                <strong className="text-white">
                  {PROJECT_ROLE_META[pendingRemoval.role].label}
                </strong>{" "}
                access to{" "}
                <strong className="text-white">
                  {currentApp?.name ?? "this project"}
                </strong>
                . An Owner or Admin will need to add you again if you want
                access back.
              </p>
            ) : (
              <p>
                <strong className="text-white">{pendingRemoval.email}</strong>{" "}
                will immediately lose{" "}
                <strong className="text-white">
                  {PROJECT_ROLE_META[pendingRemoval.role].label}
                </strong>{" "}
                access to{" "}
                <strong className="text-white">
                  {currentApp?.name ?? "this project"}
                </strong>
                .
              </p>
            )
          ) : null}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 bg-zinc-900/90 px-6 py-4">
          <button
            ref={cancelConfirmBtnRef}
            type="button"
            autoFocus
            onClick={() => confirmDialogRef.current?.close()}
            className="min-h-10 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={removing}
            onClick={() => void handleConfirmRemoval()}
            className="min-h-10 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            {removing
              ? isLeavingSelf
                ? "Leaving..."
                : "Removing..."
              : isLeavingSelf
                ? "Leave Project"
                : "Remove Member"}
          </button>
        </div>
      </dialog>
    </div>
  );
}
