export const DEFAULT_SPECIAL_EVENT_ICON = "lucide:sparkles";
export const DEFAULT_SPECIAL_EVENT_COLOR = "#6366f1";

export const SPECIAL_EVENT_COLORS = [
  { hex: "#6366f1", label: "Indigo" },
  { hex: "#10b981", label: "Emerald" },
  { hex: "#22d3ee", label: "Cyan" },
  { hex: "#f59e0b", label: "Amber" },
  { hex: "#ec4899", label: "Pink" },
  { hex: "#a855f7", label: "Purple" },
  { hex: "#f43f5e", label: "Rose" },
  { hex: "#84cc16", label: "Lime" },
] as const;

export const SPECIAL_EVENT_CATEGORIES = [
  { value: "feature", label: "Feature Usage" },
  { value: "ai", label: "AI & Scanning" },
  { value: "conversion", label: "Conversion / Goal" },
  { value: "engagement", label: "Engagement" },
  { value: "commerce", label: "Commerce & Billing" },
  { value: "custom", label: "Custom" },
] as const;

export const CURATED_SPECIAL_ICONS = [
  "lucide:scan-line",
  "lucide:camera",
  "lucide:image",
  "lucide:sparkles",
  "lucide:wand-sparkles",
  "lucide:zap",
  "lucide:rocket",
  "lucide:check-circle-2",
  "lucide:shopping-bag",
  "lucide:credit-card",
  "lucide:user-plus",
  "lucide:file-up",
  "lucide:download",
  "lucide:share-2",
  "lucide:bookmark",
  "lucide:search",
  "lucide:play",
  "lucide:bell",
  "lucide:shield-check",
  "lucide:trophy",
  "lucide:heart",
  "lucide:message-square",
  "material-symbols:scan",
  "material-symbols:photo-camera",
  "material-symbols:auto-awesome",
  "material-symbols:bolt",
  "material-symbols:shopping-cart",
  "material-symbols:verified",
  "mdi:qrcode-scan",
  "mdi:image-search",
  "tabler:scan",
  "tabler:sparkles",
] as const;

export const ICON_PREFIX_FILTERS = [
  { value: "", label: "All Icon Sets" },
  { value: "lucide", label: "Lucide" },
  { value: "material-symbols", label: "Material Symbols" },
  { value: "mdi", label: "MDI" },
  { value: "tabler", label: "Tabler" },
] as const;

/**
 * Normalize a user-supplied event identifier or display name into a clean event_key
 * (e.g. "Image Scanning" -> "image_scanning").
 */
export function normalizeSpecialEventKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_.:-]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_-]+|[_-]+$/g, "")
    .slice(0, 160);
}

export function isValidIconifyId(icon: string): boolean {
  return /^[a-z0-9-]+:[a-z0-9-]+$/i.test(icon.trim());
}

export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color.trim());
}

export function parseExpectedPropsInput(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim().slice(0, 80);
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
      if (out.length >= 30) break;
    }
  }
  return out;
}

export function sanitizeExpectedPropsList(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of input) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim().slice(0, 80);
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      out.push(trimmed);
      if (out.length >= 30) break;
    }
  }
  return out;
}
