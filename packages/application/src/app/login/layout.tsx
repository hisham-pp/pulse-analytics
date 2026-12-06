import type { Metadata } from "next";
import type { ReactNode } from "react";
import { siteConfig } from "@/lib/site-config";

export const metadata: Metadata = {
  title: "Sign In",
  description: `Sign in to ${siteConfig.name} to explore behavioral telemetry, heatmaps, conversion funnels, and Core Web Vitals.`,
  alternates: {
    canonical: "/login",
  },
  openGraph: {
    title: `Sign In | ${siteConfig.name}`,
    description: siteConfig.description,
    url: "/login",
  },
};

export default function LoginLayout({ children }: { children: ReactNode }) {
  return children;
}
