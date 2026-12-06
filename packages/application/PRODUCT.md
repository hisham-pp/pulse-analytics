# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Small product and engineering teams monitoring their web applications, collaborating across project roles (`owner`, `admin`, `editor`, `viewer`) protected by Supabase Auth and Row Level Security.

## Product Purpose

Self-hosted, multi-application behavioral web and click analytics dashboard (`Pulse Analytics`) for tracking real-time pageviews, interactive click heatmaps, user navigation flows, friction signals, conversion funnels, cohort retention, custom special events, live event streams, and Core Web Vitals.

## Positioning

Full self-hosted telemetry ownership on your own Supabase and Vercel infrastructure, combining traffic and Web Vitals monitoring with DOM click capture, rage/dead-click friction diagnostics, and spatial heatmaps without third-party analytics SaaS lock-in.

## Operating Context

- Dashboard application (`packages/application`) in the `pulse-analytics` monorepo alongside the React/Next.js tracking SDK (`packages/sdk`, `@hisham-pp/pulse-analytics-sdk`), built for standalone Vercel deployment backed by Supabase Postgres (with 90-day `pg_cron` retention) and Vercel edge geo headers.
- Authenticated routes cover `/overview`, `/behavior`, `/performance`, `/special-events`, `/clicks`, `/friction`, `/heatmap`, `/funnel`, `/users`, `/events`, `/setup`, and `/team`, alongside `/login` authentication and the public `/api/collect` ingestion endpoint.
- Persistent URL query filters (`appId`, `range`, `country`, `browser`, `os`, `device`, `utmSource`, `path`, `referrer`, `eventName`) carry context across dashboard views.
- Role capabilities separate `viewer` (view and export analytics), `editor` (+ configure special events and project settings), `admin` (+ manage team members), and `owner` (+ delete project).

## Capabilities and Constraints

- Built with Next.js App Router, React 19, MUI (`@mui/material`), Tailwind CSS v4, Recharts, Redux Toolkit, and `@supabase/ssr` / `@supabase/supabase-js`.
- Preserve self-hosted Supabase + Vercel architecture, multi-application scoping, role-based access enforcement, and non-gated `/api/collect` and metadata endpoints.

## Brand Commitments

- Name: `Pulse Analytics` (short name `Pulse`, tagline `Behavioral Web & App Telemetry`).
- Brand assets in `src/components/BrandLogo.tsx` (`BrandMark`, `BrandWordmark`), `src/lib/site-config.ts`, `src/app/icon.svg`, and `src/app/apple-icon.tsx`.
- Binding commitment: keep the `Pulse Analytics` name, dark workspace feel, and self-hosted ownership identity.

## Evidence on Hand

- Grounded in repository documentation (`README.md`), site configuration (`src/lib/site-config.ts`), role metadata (`src/lib/project-roles.ts`), navigation config (`src/components/DashboardSidebar.tsx`), and application source under `packages/application/src/`.
- No external customer testimonials, press, or third-party benchmarks exist in the repository; do not fabricate them.

## Product Principles

- Own the telemetry stack: keep event collection, retention, and analysis under the team's own Supabase and Vercel setup.
- Respect role boundaries: keep read and export flows clean for viewers while keeping configuration and member controls clearly scoped for editors, admins, and owners.
- Connect metrics to behavior: pair high-level traffic and Core Web Vitals with actionable flows, heatmaps, funnels, and friction diagnostics.
- Preserve analytical context: carry selected application and filter parameters seamlessly across views and SDK setup flows.
