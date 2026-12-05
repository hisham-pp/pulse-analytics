# Pulse Analytics SDK

Client-side SDK for tracking pageviews, clicks, and custom events in your React/Next.js applications.

## Installation

```bash
pnpm add pulse-analytics-sdk
```

## Usage

```tsx
import { Analytics } from "pulse-analytics-sdk";

<Analytics
  appId="your-app-id"
  endpoint="https://your-analytics-deployment.vercel.app/api/collect"
/>
```

## Development

This SDK is part of the Pulse Analytics monorepo. See the main README for setup instructions.
