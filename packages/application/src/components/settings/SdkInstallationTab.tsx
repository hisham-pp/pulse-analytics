"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { AnalyticsApp } from "@/lib/types";
import { SpecialEventBadge } from "@/components/SpecialEventBadge";
import {
  CoreAccordion,
  CoreAccordionItem,
  CoreBox,
  CoreButton,
  CoreCode,
  CoreCodeBlock,
  CoreEmptyState,
  CoreIcon,
  CorePaper,
  CoreSectionCard,
  CoreStack,
  CoreText,
} from "@/components/core";
import { useGetSpecialEventsQuery } from "@/store/services/analyticsApi";

interface SdkInstallationTabProps {
  currentApp: AnalyticsApp | null;
}

export function SdkInstallationTab({ currentApp }: SdkInstallationTabProps) {
  const { data: specialEvents = [] } = useGetSpecialEventsQuery(
    currentApp?.id ?? "",
    {
      skip: !currentApp?.id,
    },
  );

  const [origin, setOrigin] = useState("https://your-analytics-domain.vercel.app");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  if (!currentApp) {
    return (
      <CoreSectionCard>
        <CoreEmptyState
          icon={<CoreIcon name="code" size={32} />}
          title="No project selected"
          description="Select or register a project in the top bar to view SDK installation instructions."
        />
      </CoreSectionCard>
    );
  }

  const primaryEvent = specialEvents[0];
  const sampleKey = primaryEvent?.event_key || "image_scanning";
  const samplePropsObj: Record<string, string> = {};
  for (const prop of (primaryEvent?.expected_props ?? ["mode"]).slice(0, 3)) {
    samplePropsObj[prop] = `<${prop}>`;
  }
  const samplePropsJson = JSON.stringify(samplePropsObj);

  const sdkSnippet = [
    "// 1. Install from npm:",
    "// npm install @hisham-pp/pulse-analytics-sdk",
    "// or: pnpm add @hisham-pp/pulse-analytics-sdk",
    "// or: yarn add @hisham-pp/pulse-analytics-sdk",
    "",
    "// 2. Add to your root layout.tsx (just like @vercel/analytics):",
    'import { Analytics } from "@hisham-pp/pulse-analytics-sdk";',
    "",
    "export default function RootLayout({ children }: { children: React.ReactNode }) {",
    "  return (",
    '    <html lang="en">',
    "      <body>",
    "        {children}",
    "        <Analytics",
    `          appId="${currentApp.slug}"`,
    `          endpoint="${origin}/api/collect"`,
    "        />",
    "      </body>",
    "    </html>",
    "  );",
    "}",
  ].join("\n");

  const specialEventSnippet = [
    'import { createEventTracker, trackSpecialEvent } from "@hisham-pp/pulse-analytics-sdk";',
    "",
    "// Track your configured special event by its Event ID:",
    `trackSpecialEvent("${sampleKey}", ${samplePropsJson}, { immediate: true });`,
    "",
    "// Or create a reusable typed tracker:",
    `const trackConfiguredEvent = createEventTracker("${sampleKey}");`,
    `trackConfiguredEvent(${samplePropsJson});`,
    "",
    "// Or declarative HTML attribute (auto-tracked on click/submit):",
    `// <button data-pulse-event="${sampleKey}" data-pulse-props='${samplePropsJson}'>Trigger</button>`,
  ].join("\n");

  const specialEventsHref = `/special-events?appId=${encodeURIComponent(currentApp.id)}`;

  return (
    <CoreAccordion>
      <CoreAccordionItem
        title="SDK Integration Guide"
        subtitle="Install the SDK from npm and mount <Analytics /> in your root layout."
        defaultOpen
      >
        <CoreText variant="body2" tone="secondary" sx={{ mb: 2 }}>
          Drop <CoreCode>&lt;Analytics /&gt;</CoreCode> into your Next.js or
          React root layout to start collecting pageviews, clicks, flows, and
          Core Web Vitals.
        </CoreText>
        <CoreCodeBlock code={sdkSnippet} copyable />
      </CoreAccordionItem>

      <CoreAccordionItem
        title="Special Events Integration"
        subtitle={`Fire custom events configured for ${currentApp.name} using their Event IDs.`}
      >
        <CoreStack spacing={2}>
          <CoreStack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={{ xs: "flex-start", sm: "center" }}
            justifyContent="space-between"
          >
            <CoreText variant="body2" tone="secondary">
              Use <CoreCode>trackSpecialEvent</CoreCode>,{" "}
              <CoreCode>createEventTracker</CoreCode>, or declarative{" "}
              <CoreCode>data-pulse-event</CoreCode> attributes to record custom
              goals.
            </CoreText>
            <CoreButton
              component={Link}
              href={specialEventsHref}
              variant="outlined"
              size="small"
              startIconName="autoAwesome"
              sx={{ flexShrink: 0 }}
            >
              Manage Special Events
            </CoreButton>
          </CoreStack>

          {specialEvents.length > 0 && (
            <CoreBox sx={{ display: "flex", flexWrap: "wrap", gap: 1 }}>
              {specialEvents.map((ev) => (
                <CorePaper
                  key={ev.id}
                  variant="outlined"
                  sx={{ px: 1.5, py: 0.75, bgcolor: "background.default" }}
                >
                  <SpecialEventBadge
                    definition={ev}
                    eventName={ev.event_key}
                    compact
                  />
                </CorePaper>
              ))}
            </CoreBox>
          )}

          <CoreCodeBlock code={specialEventSnippet} />
        </CoreStack>
      </CoreAccordionItem>
    </CoreAccordion>
  );
}
