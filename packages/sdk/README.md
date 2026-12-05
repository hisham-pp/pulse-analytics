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

## Custom Events, User Identification & Flushing

```ts
import { flushAnalytics, identifyUser, trackEvent } from "pulse-analytics-sdk";

identifyUser("user_123", { email: "user@example.com", plan: "pro" });
trackEvent("action_completed", { count: 42 });
flushAnalytics();
```
