# pulse-analytics-sdk

Lightweight React & Next.js behavioral telemetry component for **Pulse Analytics** — drop-in `<Analytics />` component similar to `@vercel/analytics`.

## Installation via GitHub

```bash
pnpm add github:hisham-pp/pulse-analytics-sdk
# or
npm install github:hisham-pp/pulse-analytics-sdk
```

## Usage (Next.js App Router)

```tsx
import { Analytics } from "pulse-analytics-sdk";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics
          appId="my-web-app"
          endpoint="https://your-analytics-deployment.vercel.app/api/collect"
        />
      </body>
    </html>
  );
}
```

## Automatic Behavioral Telemetry (v0.2.0)

Enabled by default and configurable via boolean props (`trackPageviews`, `trackClicks`, `trackScrollDepth`, `trackEngagement`, `trackFriction`, `trackOutbound`, `trackForms`, `trackErrors`, `trackWebVitals`):

- **SPA Route & Query Accuracy**: Defers `document.title` capture across `history.pushState` / `replaceState` / `popstate` and stores `query` + parsed `queryParams` separately from `path`.
- **Active Engagement & Scroll Depth**: Tracks 25% / 50% / 75% / 100% scroll milestones and distinguishes active engaged time (visible tab + recent interaction) from idle time.
- **UX Friction Signals**: Detects **rage clicks** (3+ rapid clicks within 1s in the same spot) and **dead clicks** (clicks on non-interactive elements causing no navigation or DOM mutation).
- **Outbound Links, Downloads & Forms**: Automatically captures external links, file downloads, form submissions, and form abandonments (field names only, never input values).
- **Client Errors & Core Web Vitals**: Captures uncaught `error` / `unhandledrejection` events and `LCP`, `INP`, `CLS`, `TTFB` per route.
- **Batched Reliable Transport**: Uses `fetchLater()` with `AbortController` batching and `keepalive` / `sendBeacon` fallback.

## Custom & Special Events, User Identification & Flushing

Configure special events per project in your Pulse Analytics dashboard (with custom Iconify icons, colors, and conversion goals), then trigger them from your app using their configured Event ID (e.g. `image_scanning`):

```ts
import {
  createEventTracker,
  flushAnalytics,
  identifyUser,
  trackEvent,
  trackSpecialEvent,
} from "pulse-analytics-sdk";

identifyUser("user_123", { email: "user@example.com", plan: "pro" });

// Option 1: Direct call with optional immediate/oncePerSession options
trackSpecialEvent("image_scanning", { mode: "camera", durationMs: 420 }, { immediate: true });
trackEvent("action_completed", { count: 42 });

// Option 2: Reusable typed tracker
const trackImageScanning = createEventTracker<{ mode: "camera" | "upload"; success: boolean }>(
  "image_scanning",
);
trackImageScanning({ mode: "upload", success: true });
trackImageScanning.immediate({ mode: "camera", success: true });
trackImageScanning.once({ mode: "camera", success: true });

flushAnalytics();
```

### Declarative HTML Attribute Tracking

Clicks and form submissions with `data-pulse-event` are tracked automatically (`trackSpecialAttributes={true}` by default):

```tsx
<button
  data-pulse-event="image_scanning"
  data-pulse-prop-mode="camera"
  data-pulse-immediate
>
  Scan Image
</button>
```
