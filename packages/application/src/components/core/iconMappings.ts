export type IconCategory =
  | "browser"
  | "os"
  | "device"
  | "country"
  | "website";

export interface IconMappingEntry {
  icon: string;
  color?: string;
}

export const BROWSER_ICON_MAP: Record<string, IconMappingEntry> = {
  chrome: { icon: "logos:chrome" },
  "mobile chrome": { icon: "logos:chrome" },
  "chrome headless": { icon: "logos:chrome" },
  "chrome webview": { icon: "logos:chrome" },
  headlesschrome: { icon: "logos:chrome" },
  chromium: { icon: "logos:chrome" },
  firefox: { icon: "logos:firefox" },
  "mobile firefox": { icon: "logos:firefox" },
  "firefox focus": { icon: "logos:firefox" },
  "firefox reality": { icon: "logos:firefox" },
  safari: { icon: "logos:safari" },
  "mobile safari": { icon: "logos:safari" },
  edge: { icon: "logos:microsoft-edge" },
  "microsoft edge": { icon: "logos:microsoft-edge" },
  opera: { icon: "logos:opera" },
  "opera mini": { icon: "logos:opera" },
  "opera touch": { icon: "logos:opera" },
  "opera gx": { icon: "logos:opera" },
  "opera mobi": { icon: "logos:opera" },
  brave: { icon: "logos:brave" },
  vivaldi: { icon: "logos:vivaldi-icon" },
  duckduckgo: { icon: "logos:duckduckgo" },
  "samsung browser": { icon: "simple-icons:samsung", color: "#60a5fa" },
  "samsung internet": { icon: "simple-icons:samsung", color: "#60a5fa" },
  ie: { icon: "devicon:ie10" },
  "internet explorer": { icon: "devicon:ie10" },
  yandex: { icon: "logos:yandex-ru" },
  "yandex browser": { icon: "logos:yandex-ru" },
  tor: { icon: "simple-icons:torbrowser", color: "#c084fc" },
  "tor browser": { icon: "simple-icons:torbrowser", color: "#c084fc" },
  arc: { icon: "simple-icons:arc", color: "#f472b6" },
};

export const OS_ICON_MAP: Record<string, IconMappingEntry> = {
  windows: { icon: "logos:microsoft-windows-icon" },
  "windows phone": { icon: "logos:microsoft-windows-icon" },
  "windows mobile": { icon: "logos:microsoft-windows-icon" },
  macos: { icon: "mdi:apple", color: "#e4e4e7" },
  "mac os": { icon: "mdi:apple", color: "#e4e4e7" },
  "mac os x": { icon: "mdi:apple", color: "#e4e4e7" },
  ios: { icon: "mdi:apple-ios", color: "#e4e4e7" },
  android: { icon: "logos:android-icon" },
  "android-x86": { icon: "logos:android-icon" },
  ubuntu: { icon: "logos:ubuntu" },
  debian: { icon: "logos:debian" },
  fedora: { icon: "logos:fedora" },
  arch: { icon: "logos:archlinux" },
  linux: { icon: "logos:linux-tux" },
  "chrome os": { icon: "logos:chrome" },
  "chromium os": { icon: "logos:chrome" },
};

export const DEVICE_ICON_MAP: Record<string, IconMappingEntry> = {
  desktop: { icon: "lucide:monitor", color: "#a1a1aa" },
  mobile: { icon: "lucide:smartphone", color: "#a1a1aa" },
  tablet: { icon: "lucide:tablet", color: "#a1a1aa" },
  smarttv: { icon: "lucide:tv", color: "#a1a1aa" },
  tv: { icon: "lucide:tv", color: "#a1a1aa" },
  console: { icon: "lucide:gamepad-2", color: "#a1a1aa" },
  wearable: { icon: "lucide:watch", color: "#a1a1aa" },
};

export const WEBSITE_ICON_MAP: Record<string, IconMappingEntry> = {
  "direct / none": { icon: "lucide:compass", color: "#a1a1aa" },
  "google.com": { icon: "logos:google-icon" },
  google: { icon: "logos:google-icon" },
  "gemini.google.com": { icon: "material-icon-theme:gemini-ai" },
  "search.brave.com": { icon: "logos:brave" },
  "brave.com": { icon: "logos:brave" },
  brave: { icon: "logos:brave" },
  "bing.com": { icon: "logos:bing" },
  bing: { icon: "logos:bing" },
  "duckduckgo.com": { icon: "logos:duckduckgo" },
  duckduckgo: { icon: "logos:duckduckgo" },
  "ecosia.org": { icon: "simple-icons:ecosia", color: "#84cc16" },
  ecosia: { icon: "simple-icons:ecosia", color: "#84cc16" },
  "github.com": { icon: "mdi:github", color: "#f4f4f5" },
  github: { icon: "mdi:github", color: "#f4f4f5" },
  "youtube.com": { icon: "logos:youtube-icon" },
  "youtu.be": { icon: "logos:youtube-icon" },
  youtube: { icon: "logos:youtube-icon" },
  "x.com": { icon: "ri:twitter-x-fill", color: "#f4f4f5" },
  "twitter.com": { icon: "ri:twitter-x-fill", color: "#f4f4f5" },
  twitter: { icon: "ri:twitter-x-fill", color: "#f4f4f5" },
  "linkedin.com": { icon: "logos:linkedin-icon" },
  linkedin: { icon: "logos:linkedin-icon" },
  "reddit.com": { icon: "logos:reddit-icon" },
  reddit: { icon: "logos:reddit-icon" },
  "facebook.com": { icon: "logos:facebook" },
  "m.facebook.com": { icon: "logos:facebook" },
  facebook: { icon: "logos:facebook" },
  "instagram.com": { icon: "skill-icons:instagram" },
  instagram: { icon: "skill-icons:instagram" },
  "vercel.com": { icon: "simple-icons:vercel", color: "#f4f4f5" },
  vercel: { icon: "simple-icons:vercel", color: "#f4f4f5" },
  "chatgpt.com": { icon: "simple-icons:openai", color: "#e4e4e7" },
  "openai.com": { icon: "simple-icons:openai", color: "#e4e4e7" },
  openai: { icon: "simple-icons:openai", color: "#e4e4e7" },
  "claude.ai": { icon: "simple-icons:anthropic", color: "#e4e4e7" },
  "anthropic.com": { icon: "simple-icons:anthropic", color: "#e4e4e7" },
  "perplexity.ai": { icon: "simple-icons:perplexity", color: "#22d3ee" },
  perplexity: { icon: "simple-icons:perplexity", color: "#22d3ee" },
  "baidu.com": { icon: "simple-icons:baidu", color: "#60a5fa" },
  baidu: { icon: "simple-icons:baidu", color: "#60a5fa" },
};

const DEFAULT_FALLBACK_ICONS: Record<IconCategory, IconMappingEntry> = {
  browser: { icon: "lucide:globe", color: "#a1a1aa" },
  os: { icon: "lucide:cpu", color: "#a1a1aa" },
  device: { icon: "lucide:monitor-smartphone", color: "#a1a1aa" },
  country: { icon: "lucide:globe", color: "#a1a1aa" },
  website: { icon: "lucide:globe", color: "#a1a1aa" },
};

const regionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function"
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

export function getIsoCountryCode(
  country: string | null | undefined,
): string | null {
  const trimmed = country?.trim();
  if (!trimmed) return null;
  const upper = trimmed.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && upper !== "XX" && upper !== "T1") {
    return upper.toLowerCase();
  }
  return null;
}

export function formatCountryName(country: string | null | undefined): string {
  const trimmed = country?.trim();
  if (!trimmed || trimmed.toLowerCase() === "unknown") {
    return "Unknown";
  }
  const upper = trimmed.toUpperCase();
  if (/^[A-Z]{2}$/.test(upper) && upper !== "XX" && upper !== "T1") {
    try {
      return regionNames?.of(upper) || upper;
    } catch {
      return upper;
    }
  }
  return trimmed;
}

function matchFromMap(
  value: string,
  map: Record<string, IconMappingEntry>,
): IconMappingEntry | null {
  const normalized = value.trim().toLowerCase();
  if (!normalized || normalized === "unknown") return null;

  if (map[normalized]) return map[normalized];

  for (const [key, entry] of Object.entries(map)) {
    if (normalized.includes(key)) {
      return entry;
    }
  }
  return null;
}

export function resolveBrowserIcon(
  browser: string | null | undefined,
): IconMappingEntry {
  if (!browser) return DEFAULT_FALLBACK_ICONS.browser;
  return (
    matchFromMap(browser, BROWSER_ICON_MAP) ?? DEFAULT_FALLBACK_ICONS.browser
  );
}

export function resolveOsIcon(
  os: string | null | undefined,
): IconMappingEntry {
  if (!os) return DEFAULT_FALLBACK_ICONS.os;
  return matchFromMap(os, OS_ICON_MAP) ?? DEFAULT_FALLBACK_ICONS.os;
}

export function resolveDeviceIcon(
  device: string | null | undefined,
): IconMappingEntry {
  if (!device) return DEFAULT_FALLBACK_ICONS.device;
  return (
    matchFromMap(device, DEVICE_ICON_MAP) ?? DEFAULT_FALLBACK_ICONS.device
  );
}

export function resolveCountryIcon(
  country: string | null | undefined,
): IconMappingEntry {
  const code = getIsoCountryCode(country);
  if (!code) return DEFAULT_FALLBACK_ICONS.country;
  return { icon: `circle-flags:${code}` };
}

export function resolveWebsiteIcon(
  domain: string | null | undefined,
): IconMappingEntry | null {
  if (!domain) return DEFAULT_FALLBACK_ICONS.website;
  const normalized = domain
    .trim()
    .toLowerCase()
    .replace(/^www\./i, "");

  if (!normalized || normalized === "unknown") {
    return DEFAULT_FALLBACK_ICONS.website;
  }

  if (WEBSITE_ICON_MAP[normalized]) {
    return WEBSITE_ICON_MAP[normalized];
  }

  // Match regional Google search domains (e.g. google.co.uk, google.co.in, google.de)
  if (/^google\.[a-z.]{2,}$/.test(normalized)) {
    return WEBSITE_ICON_MAP["google.com"];
  }

  return null;
}

export function resolveMappedIcon(
  category: IconCategory,
  value: string | null | undefined,
): IconMappingEntry {
  switch (category) {
    case "browser":
      return resolveBrowserIcon(value);
    case "os":
      return resolveOsIcon(value);
    case "device":
      return resolveDeviceIcon(value);
    case "country":
      return resolveCountryIcon(value);
    case "website":
      return resolveWebsiteIcon(value) ?? DEFAULT_FALLBACK_ICONS.website;
  }
}
