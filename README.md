# Pulse Analytics

Self-hosted, multi-application web & click analytics dashboard built with **Next.js App Router**, **Supabase** (Auth + Postgres), and **Tailwind CSS**, designed for standalone deployment on **Vercel**.

## Monorepo Structure

This project is organized as a monorepo with two packages:

- **`packages/sdk/`** - The client-side SDK (`@hisham-pp/pulse-analytics-sdk`) published to npm
- **`packages/application/`** - The Next.js dashboard application for viewing analytics

## Using the SDK

Install from npm:

```bash
pnpm add @hisham-pp/pulse-analytics-sdk
# or
npm install @hisham-pp/pulse-analytics-sdk
```

Add to your Next.js app:

```tsx
import { Analytics } from "@hisham-pp/pulse-analytics-sdk";

<Analytics
  appId="your-app-id"
  endpoint="https://your-analytics-deployment.vercel.app/api/collect"
/>
```

## Features

- **Multi-App Support**: Register multiple applications (e.g. `gi-helper`, marketing sites, tools) under one dashboard.
- **Supabase Auth**: Protected dashboard with email/password sign-in & sign-up and Row Level Security (RLS).
- **Detailed Telemetry**:
  - Pageviews, unique visitors, sessions, and average time on page.
  - **Everywhere Clicked**: Captures clicked element tag, text/aria-label, CSS selector, `href`, and viewport coordinates.
  - **Environment**: Browser, OS, device type, screen/viewport dimensions, language, and timezone.
  - **Geography**: Country, region, and city from Vercel edge headers (`x-vercel-ip-*`).
  - **Users & Visitors**: Anonymous visitor IDs plus optional identified `userId`, `userEmail`, and custom traits.
  - **Live Event Stream**: Real-time table of the latest 50 events.
  - **90-Day Retention**: Automated `pg_cron` purge job deletes `analytics_events` older than 90 days.

## Setup

### Application (Dashboard)

1. Navigate to `packages/application/`
2. Run the SQL migrations in `supabase/migrations/` on your Supabase project
3. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
4. Install dependencies: `pnpm install`
5. Run locally: `pnpm dev`
6. Deploy to Vercel and add the same environment variables

### SDK

1. Navigate to `packages/sdk/`
2. Install dependencies: `pnpm install`
3. Build: `pnpm build`
4. Use in your applications:
   ```tsx
   import { Analytics } from "pulse-analytics-sdk";

   <Analytics
     appId="your-app-id"
     endpoint="https://your-analytics-deployment.vercel.app/api/collect"
   />
   ```
