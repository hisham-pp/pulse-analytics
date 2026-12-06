export const siteConfig = {
  name: "Pulse Analytics",
  shortName: "Pulse",
  tagline: "Behavioral Web & App Telemetry",
  description:
    "Self-hosted multi-application behavioral analytics platform for real-time pageviews, interactive click heatmaps, user navigation flows, conversion funnels, cohort retention, and Core Web Vitals.",
  keywords: [
    "Pulse Analytics",
    "web analytics",
    "behavioral analytics",
    "product telemetry",
    "click heatmap",
    "conversion funnels",
    "core web vitals",
    "cohort retention",
    "self-hosted analytics",
    "Next.js analytics",
  ],
  themeColor: "#000000",
  accentColor: "#3b82f6",
};

export function getSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) {
    return explicit.replace(/\/+$/, "");
  }
  const prodHost = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (prodHost) {
    return `https://${prodHost.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  const previewHost = process.env.VERCEL_URL?.trim();
  if (previewHost) {
    return `https://${previewHost.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }
  return "https://pulse-analytics-sand.vercel.app";
}
