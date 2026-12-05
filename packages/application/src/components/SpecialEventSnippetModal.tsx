"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, Copy, Play, X } from "lucide-react";
import { SpecialEventBadge } from "@/components/SpecialEventBadge";
import type { SpecialEventDefinition } from "@/lib/types";
import { analyticsApi } from "@/store/services/analyticsApi";
import { useAppDispatch } from "@/store/hooks";

interface Props {
  event: SpecialEventDefinition | null;
  appSlug: string;
  onClose: () => void;
}

export function SpecialEventSnippetModal({ event, appSlug, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const dispatch = useAppDispatch();
  const [copiedMode, setCopiedMode] = useState<"sdk" | "attr" | null>(null);
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    setTestResult(null);
    setCopiedMode(null);

    if (event && !dialog.open) {
      dialog.showModal();
    } else if (!event && dialog.open) {
      dialog.close();
    }
  }, [event]);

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
      if (pressedOutside && outside(e)) dialog.close();
    };

    dialog.addEventListener("pointerdown", onDown);
    dialog.addEventListener("pointerup", onUp);
    return () => {
      dialog.removeEventListener("pointerdown", onDown);
      dialog.removeEventListener("pointerup", onUp);
    };
  }, []);

  if (!event) {
    return null;
  }

  const samplePropsObj: Record<string, string> = {};
  for (const key of event.expected_props.slice(0, 5)) {
    samplePropsObj[key] = `<${key}>`;
  }
  const propsJson =
    Object.keys(samplePropsObj).length > 0
      ? JSON.stringify(samplePropsObj, null, 2)
      : `{ /* optional metadata */ }`;

  const sdkCode = `import { createEventTracker, trackSpecialEvent } from "pulse-analytics-sdk";

// Option A: Direct trigger
trackSpecialEvent("${event.event_key}", ${propsJson}${
    event.is_goal ? `, { immediate: true }` : ""
  });

// Option B: Reusable tracker
const track${event.name.replace(/[^a-zA-Z0-9]/g, "") || "Special"} = createEventTracker("${event.event_key}");
track${event.name.replace(/[^a-zA-Z0-9]/g, "") || "Special"}(${propsJson});`;

  const attrLines = [
    `<button`,
    `  data-pulse-event="${event.event_key}"`,
    ...event.expected_props
      .slice(0, 3)
      .map((prop) => `  data-pulse-prop-${prop}="example"`),
    ...(event.is_goal ? [`  data-pulse-immediate`] : []),
    `>`,
    `  ${event.name}`,
    `</button>`,
  ].join("\n");

  async function copyCode(mode: "sdk" | "attr", code: string) {
    await navigator.clipboard.writeText(code);
    setCopiedMode(mode);
    window.setTimeout(() => setCopiedMode(null), 2000);
  }

  async function sendTestTrigger() {
    if (!event || !appSlug) return;
    setSendingTest(true);
    setTestResult(null);
    try {
      const samplePayload: Record<string, unknown> = { test: true };
      for (const prop of event.expected_props.slice(0, 5)) {
        samplePayload[prop] = `sample_${prop}`;
      }
      const res = await fetch("/api/collect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          appId: appSlug,
          eventType: "custom",
          eventName: event.event_key,
          path: "/dashboard-test",
          visitorId: "dashboard_test_visitor",
          sessionId: `dashboard_test_${Date.now()}`,
          props: samplePayload,
        }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(body.error || `Request failed (${res.status})`);
      }
      setTestResult(
        `Sent test "${event.event_key}" event to ${appSlug}. Refreshing stats...`,
      );
      dispatch(analyticsApi.util.invalidateTags(["Analytics", "Filters"]));
    } catch (err) {
      setTestResult(
        err instanceof Error ? err.message : "Failed to send test event",
      );
    } finally {
      setSendingTest(false);
    }
  }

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
            SDK Integration Snippet
          </h1>
          <div className="mt-2">
            <SpecialEventBadge definition={event} eventName={event.event_key} />
          </div>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close integration snippet dialog"
          className="min-h-9 min-w-9 rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              TypeScript / React SDK
            </h2>
            <button
              type="button"
              onClick={() => void copyCode("sdk", sdkCode)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              {copiedMode === "sdk" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
            {sdkCode}
          </pre>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Declarative HTML Attribute (Zero-JS)
            </h2>
            <button
              type="button"
              onClick={() => void copyCode("attr", attrLines)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              {copiedMode === "attr" ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
          </div>
          <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
            {attrLines}
          </pre>
        </div>

        {appSlug && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
            <div className="text-xs text-zinc-400">
              Want to verify tracking right now? Send a sample{" "}
              <code className="text-indigo-300">{event.event_key}</code> event to{" "}
              <code className="text-zinc-200">{appSlug}</code>.
            </div>
            <button
              type="button"
              onClick={() => void sendTestTrigger()}
              disabled={sendingTest}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {sendingTest ? "Sending..." : "Send Test Event"}
            </button>
            {testResult && (
              <p className="w-full text-xs text-emerald-300" role="status">
                {testResult}
              </p>
            )}
          </div>
        )}
      </div>
    </dialog>
  );
}
