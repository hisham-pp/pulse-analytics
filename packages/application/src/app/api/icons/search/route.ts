import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { CURATED_SPECIAL_ICONS } from "@/lib/special-events";

interface IconifySearchApiResponse {
  icons?: string[];
  total?: number;
  collections?: Record<string, { name?: string }>;
}

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 80);
  const prefix = (request.nextUrl.searchParams.get("prefix") || "")
    .trim()
    .replace(/[^a-z0-9,-]/gi, "")
    .slice(0, 120);
  const rawLimit = Number(request.nextUrl.searchParams.get("limit") || "48");
  const limit = Number.isFinite(rawLimit)
    ? Math.max(8, Math.min(64, Math.round(rawLimit)))
    : 48;

  if (!q) {
    const filtered = prefix
      ? CURATED_SPECIAL_ICONS.filter((id) =>
          prefix.split(",").some((p) => id.startsWith(`${p}:`)),
        )
      : [...CURATED_SPECIAL_ICONS];

    return NextResponse.json(
      {
        icons: filtered.slice(0, limit),
        total: filtered.length,
        source: "curated",
      },
      {
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      },
    );
  }

  try {
    const url = new URL("https://api.iconify.design/search");
    url.searchParams.set("query", q);
    url.searchParams.set("limit", String(limit));
    if (prefix) {
      url.searchParams.set("prefixes", prefix);
    }

    const res = await fetch(url.toString(), {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      throw new Error(`Iconify API returned ${res.status}`);
    }

    const data = (await res.json()) as IconifySearchApiResponse;
    const icons = Array.isArray(data.icons) ? data.icons : [];
    const collections: Record<string, string> = {};
    if (data.collections && typeof data.collections === "object") {
      for (const [key, meta] of Object.entries(data.collections)) {
        if (meta?.name) collections[key] = meta.name;
      }
    }

    return NextResponse.json(
      {
        icons,
        total: typeof data.total === "number" ? data.total : icons.length,
        collections,
        source: "iconify",
      },
      {
        headers: {
          "Cache-Control": "private, max-age=300",
        },
      },
    );
  } catch {
    const needle = q.toLowerCase();
    const fallbackIcons = CURATED_SPECIAL_ICONS.filter((icon) => {
      const matchesQuery = icon.toLowerCase().includes(needle);
      const matchesPrefix =
        !prefix || prefix.split(",").some((p) => icon.startsWith(`${p}:`));
      return matchesQuery && matchesPrefix;
    });

    return NextResponse.json({
      icons: fallbackIcons,
      total: fallbackIcons.length,
      collections: {},
      source: "fallback",
    });
  }
}
