"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { INVITABLE_ROLE_OPTIONS, PROJECT_ROLE_META } from "@/lib/project-roles";
import type { InvitableProjectRole } from "@/lib/types";
import {
  CoreAlert,
  CoreBox,
  CoreButton,
  CorePaper,
  CoreRadio,
  CoreSectionCard,
  CoreStack,
  CoreText,
  CoreTextField,
} from "@/components/core";
import {
  extractApiErrorMessage,
  useInviteProjectMemberMutation,
} from "@/store/services/analyticsApi";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function TeamInviteForm({
  appId,
  embedded = false,
  onCancel,
}: {
  appId: string;
  embedded?: boolean;
  onCancel?: () => void;
}) {
  const emailInputId = useId();
  const emailInputRef = useRef<HTMLInputElement>(null);
  const [inviteMember, { isLoading: inviting }] = useInviteProjectMemberMutation();

  const [email, setEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<InvitableProjectRole>("viewer");
  const [touched, setTouched] = useState(false);
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const trimmedEmail = email.trim();
  const isEmailValid = EMAIL_PATTERN.test(trimmedEmail);
  const showError = (submitAttempted || touched) && !isEmailValid;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    setSubmitAttempted(true);

    if (!isEmailValid) {
      emailInputRef.current?.focus();
      return;
    }
    if (!appId) return;

    try {
      const added = await inviteMember({
        appId,
        email: trimmedEmail.toLowerCase(),
        role: inviteRole,
      }).unwrap();

      setEmail("");
      setTouched(false);
      setSubmitAttempted(false);
      setFeedback({
        type: "success",
        text: `Added ${added.email} as ${PROJECT_ROLE_META[added.role].label}. They can now open this project immediately.`,
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: extractApiErrorMessage(err, "Failed to add user to project."),
      });
    }
  }

  const formContent = (
    <CoreBox
      component="form"
      method="POST"
      onSubmit={handleSubmit}
      noValidate
      sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}
    >
      <CoreBox sx={{ maxWidth: embedded ? "100%" : 480 }}>
        <CoreTextField
          id={emailInputId}
          inputRef={emailInputRef}
          name="email"
          type="email"
          label="User Email"
          required
          fullWidth
          size="medium"
          autoFocus={embedded}
          value={email}
          error={showError}
          helperText={
            showError
              ? !trimmedEmail
                ? "Enter the user's email address."
                : "Enter a valid email address (you@example.com)."
              : "The teammate must already have a Pulse Analytics account."
          }
          onBlur={() => setTouched(true)}
          onChange={(e) => {
            setEmail(e.target.value);
            setFeedback(null);
          }}
          placeholder="teammate@company.com"
          slotProps={{
            htmlInput: {
              autoComplete: "email",
              autoCorrect: "off",
              autoCapitalize: "none",
              spellCheck: false,
              enterKeyHint: "done",
            },
          }}
        />
      </CoreBox>

      <CoreBox component="fieldset" sx={{ border: 0, m: 0, p: 0 }}>
        <CoreText
          component="legend"
          variant="caption"
          tone="secondary"
          sx={{ fontWeight: 600, mb: 1 }}
        >
          Assign Role
        </CoreText>
        <CoreBox
          sx={{
            display: "grid",
            gap: 1.5,
            gridTemplateColumns: embedded
              ? "1fr"
              : { xs: "1fr", sm: "repeat(3, 1fr)" },
          }}
        >
          {INVITABLE_ROLE_OPTIONS.map((option) => {
            const selected = inviteRole === option.value;
            const radioId = `${emailInputId}-${option.value}`;
            return (
              <CorePaper
                key={option.value}
                component="label"
                htmlFor={radioId}
                variant="outlined"
                sx={{
                  p: 1.5,
                  cursor: "pointer",
                  bgcolor: selected
                    ? "rgba(59, 130, 246, 0.08)"
                    : "background.default",
                  borderColor: selected ? "primary.main" : "divider",
                  display: "block",
                  "&:has(:focus-visible)": {
                    outline: "2px solid #60a5fa",
                    outlineOffset: "2px",
                  },
                }}
              >
                <CoreStack direction="row" spacing={1} alignItems="center">
                  <CoreRadio
                    id={radioId}
                    name="inviteRole"
                    size="small"
                    checked={selected}
                    onChange={() => setInviteRole(option.value)}
                    sx={{ p: 0.25 }}
                  />
                  <CoreText variant="body2" sx={{ fontWeight: 600 }}>
                    {option.label}
                  </CoreText>
                </CoreStack>
                <CoreText
                  variant="caption"
                  tone="secondary"
                  sx={{ display: "block", mt: 0.5, pl: 3.25 }}
                >
                  {option.description}
                </CoreText>
              </CorePaper>
            );
          })}
        </CoreBox>
      </CoreBox>

      {feedback ? (
        <CoreAlert
          severity={feedback.type}
          role={feedback.type === "error" ? "alert" : "status"}
        >
          {feedback.text}
        </CoreAlert>
      ) : null}

      <CoreStack direction="row" spacing={1.5} alignItems="center">
        <CoreButton
          type="submit"
          variant="contained"
          startIconName="groupAdd"
          disabled={inviting}
        >
          {inviting ? "Adding User..." : "Add to Project"}
        </CoreButton>
        {onCancel ? (
          <CoreButton type="button" variant="outlined" onClick={onCancel}>
            Close
          </CoreButton>
        ) : null}
      </CoreStack>
    </CoreBox>
  );

  if (embedded) {
    return formContent;
  }

  return (
    <CoreSectionCard
      title="Invite User to Project"
      subtitle="Grant immediate access to an existing Pulse Analytics account by email address."
    >
      {formContent}
    </CoreSectionCard>
  );
}
