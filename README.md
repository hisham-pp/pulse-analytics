# Pulse Analytics

Self-hosted, multi-application web & click analytics dashboard built with **Next.js App Router**, **Supabase** (Auth + Postgres), and **MUI / Tailwind CSS**, designed for standalone deployment on **Vercel**.

## Monorepo Structure

This project is organized as a pnpm monorepo with two packages:

- **`packages/sdk/`** - The client-side SDK (`pulse-analytics-sdk`) published to npm
- **`packages/application/`** - The Next.js dashboard application for viewing analytics

## Using the SDK

Install from npm:

```bash
npm install pulse-analytics-sdk
# or
pnpm add pulse-analytics-sdk
# or
yarn add pulse-analytics-sdk
```

Add to your Next.js app:

```tsx
import { Analytics } from "pulse-analytics-sdk";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
        <Analytics
          appId="your-app-id"
          endpoint="https://your-analytics-deployment.vercel.app/api/collect"
        />
      </body>
    </html>
  );
}
```

## Features

- **Multi-App Support**: Register multiple applications (e.g. `gi-helper`, `sky-movie`, marketing sites, tools) under one dashboard with role-based access (`owner`, `admin`, `editor`, `viewer`).
- **Supabase Auth**: Protected dashboard with email/password sign-in & sign-up and Row Level Security (RLS).
- **Special Events & Goals**: Configure project-scoped custom events with Iconify icons, expected properties, and goal conversion tracking.
- **Detailed Telemetry**:
  - Pageviews, unique visitors, sessions, scroll depth, and active engagement time.
  - **Everywhere Clicked & Heatmaps**: Captures clicked element tag, text/aria-label, CSS selector, `href`, and viewport coordinates.
  - **UX Friction & Web Vitals**: Rage clicks, dead clicks, form abandonments, client errors, and `LCP`, `INP`, `CLS`, `TTFB`.
  - **Environment & Geography**: Browser, OS, device type, screen/viewport dimensions, language, timezone, and Vercel edge geo headers (`x-vercel-ip-*`).
  - **Users & Visitors**: Anonymous visitor IDs plus optional identified `userId`, `userEmail`, and custom traits.
  - **Live Event Stream**: Real-time table of collected events and visitor session timelines.
  - **90-Day Retention**: Automated `pg_cron` purge job deletes `analytics_events` older than 90 days.

## Setup

### Application (Dashboard)

1. Run the SQL migrations in `packages/application/supabase/migrations/` on your Supabase project
2. Copy `packages/application/.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Install dependencies from the monorepo root: `pnpm install`
4. Run locally: `pnpm dev:app`
5. Verify & build: `pnpm typecheck`, `pnpm lint`, `pnpm build:app`
6. Deploy `packages/application` to Vercel and add the same environment variables

### Publishing the SDK

1. Update `"version"` in `packages/sdk/package.json`
2. Verify build and package contents:
   ```bash
   pnpm --filter pulse-analytics-sdk typecheck
   pnpm build:sdk
   ```
3. Commit and push changes, then authenticate and publish to npm:
   ```bash
   npm login
   pnpm publish:sdk
   ```
