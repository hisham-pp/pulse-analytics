"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { IconifyPicker } from "@/components/IconifyPicker";
import { SpecialEventBadge } from "@/components/SpecialEventBadge";
import {
  DEFAULT_SPECIAL_EVENT_COLOR,
  DEFAULT_SPECIAL_EVENT_ICON,
  isValidHexColor,
  isValidIconifyId,
  normalizeSpecialEventKey,
  parseExpectedPropsInput,
  SPECIAL_EVENT_CATEGORIES,
  SPECIAL_EVENT_COLORS,
} from "@/lib/special-events";
import type { SpecialEventDefinition } from "@/lib/types";
import {
  extractApiErrorMessage,
  useCreateSpecialEventMutation,
  useUpdateSpecialEventMutation,
} from "@/store/services/analyticsApi";

export interface SpecialEventPrefill {
  eventKey: string;
  name?: string;
  expectedProps?: string[];
}

interface Props {
  open: boolean;
  appId: string;
  appName?: string;
  editingEvent?: SpecialEventDefinition | null;
  prefill?: SpecialEventPrefill | null;
  onClose: () => void;
}

function toDisplayName(key: string): string {
  return key
    .replace(/[_.-]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
    .trim();
}

export function SpecialEventModal({
  open,
  appId,
  appName,
  editingEvent,
  prefill,
  onClose,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const keyInputRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const nameId = useId();
  const keyId = useId();
  const keyHelpId = useId();
  const keyErrId = useId();
  const nameErrId = useId();
  const categoryId = useId();
  const descId = useId();
  const propsId = useId();
  const goalId = useId();

  const [createSpecialEvent, { isLoading: creating }] =
    useCreateSpecialEventMutation();
  const [updateSpecialEvent, { isLoading: updating }] =
    useUpdateSpecialEventMutation();

  const saving = creating || updating;

  const [name, setName] = useState("");
  const [eventKey, setEventKey] = useState("");
  const [keyManuallyEdited, setKeyManuallyEdited] = useState(false);
  const [icon, setIcon] = useState(DEFAULT_SPECIAL_EVENT_ICON);
  const [color, setColor] = useState(DEFAULT_SPECIAL_EVENT_COLOR);
  const [category, setCategory] = useState("feature");
  const [description, setDescription] = useState("");
  const [isGoal, setIsGoal] = useState(false);
  const [expectedPropsRaw, setExpectedPropsRaw] = useState("");
  const [nameTouched, setNameTouched] = useState(false);
  const [keyTouched, setKeyTouched] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSubmitError(null);
    setNameTouched(false);
    setKeyTouched(false);

    if (editingEvent) {
      setName(editingEvent.name);
      setEventKey(editingEvent.event_key);
      setKeyManuallyEdited(true);
      setIcon(editingEvent.icon);
      setColor(editingEvent.color);
      setCategory(editingEvent.category || "custom");
      setDescription(editingEvent.description ?? "");
      setIsGoal(editingEvent.is_goal);
      setExpectedPropsRaw((editingEvent.expected_props ?? []).join(", "));
    } else if (prefill) {
      setName(prefill.name || toDisplayName(prefill.eventKey));
      setEventKey(prefill.eventKey);
      setKeyManuallyEdited(true);
      setIcon(DEFAULT_SPECIAL_EVENT_ICON);
      setColor(DEFAULT_SPECIAL_EVENT_COLOR);
      setCategory("feature");
      setDescription("");
      setIsGoal(false);
      setExpectedPropsRaw((prefill.expectedProps ?? []).join(", "));
    } else {
      setName("");
      setEventKey("");
      setKeyManuallyEdited(false);
      setIcon(DEFAULT_SPECIAL_EVENT_ICON);
      setColor(DEFAULT_SPECIAL_EVENT_COLOR);
      setCategory("feature");
      setDescription("");
      setIsGoal(false);
      setExpectedPropsRaw("");
    }
  }, [open, editingEvent, prefill]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      nameInputRef.current?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive-enhancement click-outside fallback when HTMLDialogElement.closedBy is unavailable
  useEffect(() => {
    const dialog = dialogRef.current;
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

  const normalizedKey = normalizeSpecialEventKey(eventKey);
  const nameInvalid = nameTouched && !name.trim();
  const keyInvalid = keyTouched && !normalizedKey;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setNameTouched(true);
    setKeyTouched(true);
    setSubmitError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      nameInputRef.current?.focus();
      return;
    }
    if (!normalizedKey) {
      keyInputRef.current?.focus();
      return;
    }

    const safeIcon = isValidIconifyId(icon) ? icon : DEFAULT_SPECIAL_EVENT_ICON;
    const safeColor = isValidHexColor(color)
      ? color
      : DEFAULT_SPECIAL_EVENT_COLOR;
    const expectedProps = parseExpectedPropsInput(expectedPropsRaw);

    try {
      if (editingEvent) {
        await updateSpecialEvent({
          id: editingEvent.id,
          appId,
          name: trimmedName,
          eventKey: normalizedKey,
          description: description.trim() || null,
          icon: safeIcon,
          color: safeColor,
          category,
          isGoal,
          expectedProps,
        }).unwrap();
      } else {
        await createSpecialEvent({
          appId,
          name: trimmedName,
          eventKey: normalizedKey,
          description: description.trim() || null,
          icon: safeIcon,
          color: safeColor,
          category,
          isGoal,
          expectedProps,
        }).unwrap();
      }
      onClose();
    } catch (err) {
      setSubmitError(
        extractApiErrorMessage(err, "Failed to save special event configuration"),
      );
    }
  }

  const previewDefinition: SpecialEventDefinition = {
    id: editingEvent?.id ?? "preview",
    app_id: appId,
    event_key: normalizedKey || "image_scanning",
    name: name.trim() || "Image Scanning",
    description: description.trim() || null,
    icon,
    color,
    category,
    is_goal: isGoal,
    expected_props: parseExpectedPropsInput(expectedPropsRaw),
    created_at: "",
    updated_at: "",
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: "any" } as Record<string, unknown>)}
      onClose={() => {
        if (dialogRef.current) {
          dialogRef.current.returnValue = "";
        }
        onClose();
      }}
      className="m-auto w-full max-w-2xl rounded-2xl border border-zinc-800 bg-zinc-900 p-0 text-zinc-100 shadow-2xl open:flex open:max-h-[90vh] open:flex-col"
    >
      <div className="flex items-start justify-between gap-4 border-b border-zinc-800 px-6 py-4">
        <div>
          <h1 id={titleId} className="text-base font-semibold text-white">
            {editingEvent
              ? "Edit Special Event"
              : "Configure Special Event"}
          </h1>
          <p className="mt-0.5 text-xs text-zinc-400">
            {appName
              ? `Project: ${appName} — define an Event ID and Iconify icon to track this action.`
              : "Define an Event ID and Iconify icon for this project."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close special event dialog"
          className="min-h-9 min-w-9 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Live Preview Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/80 px-4 py-3">
            <div>
              <span className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-500">
                Live Dashboard Preview
              </span>
              <SpecialEventBadge
                definition={previewDefinition}
                eventName={previewDefinition.event_key}
              />
            </div>
            <code className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 font-mono text-xs text-indigo-300">
              trackSpecialEvent(&quot;{previewDefinition.event_key}&quot;)
            </code>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={nameId}
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Display Name <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                ref={nameInputRef}
                id={nameId}
                name="name"
                type="text"
                required
                autoFocus
                value={name}
                aria-invalid={nameInvalid ? "true" : undefined}
                aria-describedby={nameInvalid ? nameErrId : undefined}
                onBlur={() => setNameTouched(true)}
                onChange={(e) => {
                  const next = e.target.value;
                  setName(next);
                  if (!keyManuallyEdited) {
                    setEventKey(normalizeSpecialEventKey(next));
                  }
                }}
                placeholder="e.g. Image Scanning"
                className="min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              />
              {nameInvalid && (
                <p id={nameErrId} className="mt-1 text-xs text-rose-400">
                  Please enter a display name (for example: Image Scanning).
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor={keyId}
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Event ID / Key <span aria-hidden="true" className="text-rose-400">*</span>
              </label>
              <input
                ref={keyInputRef}
                id={keyId}
                name="eventKey"
                type="text"
                required
                value={eventKey}
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={keyInvalid ? "true" : undefined}
                aria-describedby={keyInvalid ? `${keyHelpId} ${keyErrId}` : keyHelpId}
                onBlur={() => setKeyTouched(true)}
                onChange={(e) => {
                  setKeyManuallyEdited(true);
                  setEventKey(e.target.value);
                }}
                placeholder="e.g. image_scanning"
                className="min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-sm text-white outline-none focus:border-indigo-500"
              />
              <p id={keyHelpId} className="mt-1 text-[11px] text-zinc-400">
                Normalized ID:{" "}
                <code className="text-indigo-300">
                  {normalizedKey || "—"}
                </code>
              </p>
              {keyInvalid && (
                <p id={keyErrId} className="mt-1 text-xs text-rose-400">
                  Enter an Event ID using letters, numbers, underscores, or hyphens.
                </p>
              )}
            </div>
          </div>

          {/* Iconify Search & Picker */}
          <IconifyPicker value={icon} color={color} onChange={setIcon} />

          {/* Color & Category */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-zinc-300">
                Accent Color
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {SPECIAL_EVENT_COLORS.map((swatch) => {
                  const selected =
                    color.toLowerCase() === swatch.hex.toLowerCase();
                  return (
                    <button
                      key={swatch.hex}
                      type="button"
                      onClick={() => setColor(swatch.hex)}
                      aria-label={`Color ${swatch.label}`}
                      aria-pressed={selected}
                      className={`h-8 w-8 rounded-lg border transition ${
                        selected
                          ? "scale-110 border-white ring-2 ring-white/30"
                          : "border-zinc-700 hover:scale-105"
                      }`}
                      style={{ backgroundColor: swatch.hex }}
                    />
                  );
                })}
                <input
                  type="color"
                  aria-label="Custom accent color"
                  value={isValidHexColor(color) ? color : DEFAULT_SPECIAL_EVENT_COLOR}
                  onChange={(e) => setColor(e.target.value)}
                  className="h-8 w-10 cursor-pointer rounded-lg border border-zinc-700 bg-zinc-950 p-0.5"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor={categoryId}
                className="mb-1.5 block text-xs font-medium text-zinc-300"
              >
                Category
              </label>
              <select
                id={categoryId}
                name="category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
              >
                {SPECIAL_EVENT_CATEGORIES.map((cat) => (
                  <option key={cat.value} value={cat.value}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={propsId}
                className="mb-1 block text-xs font-medium text-zinc-300"
              >
                Expected Properties (optional)
              </label>
              <input
                id={propsId}
                name="expectedProps"
                type="text"
                value={expectedPropsRaw}
                onChange={(e) => setExpectedPropsRaw(e.target.value)}
                placeholder="e.g. mode, durationMs, confidence"
                autoComplete="off"
                spellCheck={false}
                className="min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 font-mono text-xs text-white outline-none focus:border-indigo-500"
              />
              <p className="mt-1 text-[11px] text-zinc-400">
                Comma-separated property keys used in generated SDK snippets.
              </p>
            </div>

            <div className="flex items-start pt-5">
              <div className="flex items-start gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 px-3.5 py-2.5">
                <input
                  id={goalId}
                  name="isGoal"
                  type="checkbox"
                  checked={isGoal}
                  onChange={(e) => setIsGoal(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-zinc-600 accent-emerald-500"
                />
                <label htmlFor={goalId} className="cursor-pointer text-xs">
                  <span className="block font-medium text-zinc-200">
                    Mark as Conversion Goal
                  </span>
                  <span className="text-[11px] text-zinc-400">
                    Include in Goal Conversion Rate metrics across sessions.
                  </span>
                </label>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor={descId}
              className="mb-1 block text-xs font-medium text-zinc-300"
            >
              Description (optional)
            </label>
            <textarea
              id={descId}
              name="description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When does this event fire? e.g. Fired when a user completes an image scan in GI Helper."
              className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
            />
          </div>

          {submitError && (
            <p
              role="alert"
              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300"
            >
              {submitError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-zinc-800 bg-zinc-900/90 px-6 py-4">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="min-h-10 rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-10 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : editingEvent
                ? "Save Changes"
                : "Create Special Event"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
