# Pulse Analytics

Self-hosted, multi-application web & click analytics dashboard built with **Next.js App Router**, **Supabase** (Auth + Postgres), and **Tailwind CSS**, designed for standalone deployment on **Vercel**.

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

1. Run the SQL migrations in `supabase/migrations/` (`20261205000001_init_analytics.sql` and `20261205000002_auto_delete_90_days.sql`) on your Supabase project.
2. Copy `.env.example` to `.env.local` and set:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`
3. Deploy to Vercel as a separate project and add the same environment variables.
4. Install [`pulse-analytics-sdk`](https://github.com/hisham-pp/pulse-analytics-sdk) in any React / Next.js app:
   ```bash
   pnpm add github:hisham-pp/pulse-analytics-sdk
   ```
   ```tsx
   import { Analytics } from "pulse-analytics-sdk";

   <Analytics
     appId="gi-helper"
     endpoint="https://your-analytics-deployment.vercel.app/api/collect"
   />
   ```
