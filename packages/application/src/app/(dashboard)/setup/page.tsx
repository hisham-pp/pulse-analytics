"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy, Sparkles } from "lucide-react";
import { SpecialEventBadge } from "@/components/SpecialEventBadge";
import {
  useGetAppsQuery,
  useGetSpecialEventsQuery,
} from "@/store/services/analyticsApi";

export default function SetupPage() {
  const searchParams = useSearchParams();
  const appId = searchParams.get("appId");
  const { data: apps = [] } = useGetAppsQuery();
  const currentApp = apps.find((a) => a.id === appId || a.slug === appId) ?? null;
  const resolvedAppId = currentApp?.id ?? appId ?? "";
  const resolvedAppSlug = currentApp?.slug ?? appId ?? "your-app-id";
  const { data: specialEvents = [] } = useGetSpecialEventsQuery(resolvedAppId, {
    skip: !resolvedAppId,
  });

  const [copied, setCopied] = useState(false);
  const [copiedSpecial, setCopiedSpecial] = useState(false);
  const [origin, setOrigin] = useState("https://your-analytics-domain.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const primaryEvent = specialEvents[0];
  const sampleKey = primaryEvent?.event_key || "image_scanning";
  const samplePropsObj: Record<string, string> = {};
  for (const prop of (primaryEvent?.expected_props ?? ["mode"]).slice(0, 3)) {
    samplePropsObj[prop] = `<${prop}>`;
  }
  const samplePropsJson = JSON.stringify(samplePropsObj);

  const sdkSnippet = appId
    ? `// 1. Install from npm:
// npm install pulse-analytics-sdk
// or: pnpm add pulse-analytics-sdk
// or: yarn add pulse-analytics-sdk

// 2. Add to your root layout.tsx (just like @vercel/analytics):
import { Analytics } from "pulse-analytics-sdk";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics
          appId="${resolvedAppSlug}"
          endpoint="${origin}/api/collect"
        />
      </body>
    </html>
  );
}`
    : "Please select an app to view setup instructions";

  const specialEventSnippet = `import { createEventTracker, trackSpecialEvent } from "pulse-analytics-sdk";

// Track your configured special event by its Event ID:
trackSpecialEvent("${sampleKey}", ${samplePropsJson}, { immediate: true });

// Or create a reusable typed tracker:
const trackConfiguredEvent = createEventTracker("${sampleKey}");
trackConfiguredEvent(${samplePropsJson});

// Or declarative HTML attribute (auto-tracked on click/submit):
// <button data-pulse-event="${sampleKey}" data-pulse-props='${samplePropsJson}'>Trigger</button>`;

  async function copySnippet() {
    if (!appId) return;
    await navigator.clipboard.writeText(sdkSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function copySpecialSnippet() {
    await navigator.clipboard.writeText(specialEventSnippet);
    setCopiedSpecial(true);
    setTimeout(() => setCopiedSpecial(false), 2000);
  }

  const specialEventsHref = appId
    ? `/special-events?appId=${encodeURIComponent(appId)}`
    : "/special-events";

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">
              SDK Integration Guide
            </h2>
            <p className="mt-1 text-xs text-zinc-400">
              Install the SDK from npm and drop the{" "}
              <code className="text-indigo-300">&lt;Analytics /&gt;</code>{" "}
              component into your app layout.
            </p>
          </div>
          {appId && (
            <button
              type="button"
              onClick={() => void copySnippet()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Snippet
                </>
              )}
            </button>
          )}
        </div>

        <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
          {sdkSnippet}
        </pre>
      </section>

      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-white">
                Special Events Integration
              </h2>
            </div>
            <p className="mt-1 text-xs text-zinc-400">
              Fire special events configured for{" "}
              <span className="font-medium text-zinc-200">
                {currentApp?.name ?? "this project"}
              </span>{" "}
              using their configured Event IDs.{" "}
              <Link
                href={specialEventsHref}
                className="text-indigo-300 underline-offset-2 hover:underline"
              >
                Manage special events &amp; icons
              </Link>
              .
            </p>
          </div>

          <button
            type="button"
            onClick={() => void copySpecialSnippet()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-700"
          >
            {copiedSpecial ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Snippet
              </>
            )}
          </button>
        </div>

        {specialEvents.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {specialEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2"
              >
                <SpecialEventBadge definition={ev} eventName={ev.event_key} compact />
              </div>
            ))}
          </div>
        )}

        <pre className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-200">
          {specialEventSnippet}
        </pre>
      </section>
    </div>
  );
}
