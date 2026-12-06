import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site-config";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/login",
          "/manifest.webmanifest",
          "/browserconfig.xml",
          "/favicon.ico",
          "/icon.svg",
          "/icons/",
          "/safari-pinned-tab.svg",
          "/opengraph-image",
          "/twitter-image",
        ],
        disallow: [
          "/api/",
          "/overview",
          "/behavior",
          "/performance",
          "/clicks",
          "/special-events",
          "/friction",
          "/heatmap",
          "/funnel",
          "/users",
          "/events",
          "/setup",
          "/settings",
          "/team",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
