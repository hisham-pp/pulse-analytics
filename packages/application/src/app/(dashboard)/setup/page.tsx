"use client";

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Copy } from "lucide-react";

export default function SetupPage() {
  const searchParams = useSearchParams();
  const appId = searchParams.get("appId");
  const [copied, setCopied] = useState(false);
  const [origin, setOrigin] = useState("https://your-analytics-domain.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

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
          appId="${appId}"
          endpoint="${origin}/api/collect"
        />
      </body>
    </html>
  );
}`
    : "Please select an app to view setup instructions";

  async function copySnippet() {
    if (!appId) return;
    await navigator.clipboard.writeText(sdkSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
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
  );
}
