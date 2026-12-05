import { NextRequest, NextResponse } from "next/server";
import { UAParser } from "ua-parser-js";
import { createAdminClient } from "@/lib/supabase/admin";
import type { EventType } from "@/lib/types";

const ALLOWED_TYPES = new Set<EventType>(["pageview", "click", "custom", "leave"]);

function corsHeaders(origin: string | null) {
  return {
    "Access-Control-Allow-Origin": origin || "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get("origin");
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(origin),
  });
}

interface IncomingEvent {
  eventType?: string;
  eventName?: string;
  path?: string;
  url?: string;
  title?: string;
  referrer?: string;
  visitorId?: string;
  sessionId?: string;
  userId?: string;
  userEmail?: string;
  userTraits?: Record<string, unknown>;
  screenWidth?: number;
  screenHeight?: number;
  viewportWidth?: number;
  viewportHeight?: number;
  language?: string;
  timezone?: string;
  clickTag?: string;
  clickText?: string;
  clickSelector?: string;
  clickHref?: string;
  clickX?: number;
  clickY?: number;
  clickXPct?: number;
  clickYPct?: number;
  durationMs?: number;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  props?: Record<string, unknown>;
}

function normalizeDeviceType(rawType: string | undefined, uaString: string): string {
  if (/bot|crawler|spider|headless/i.test(uaString)) return "bot";
  if (rawType === "mobile") return "mobile";
  if (rawType === "tablet") return "tablet";
  if (rawType === "smarttv" || rawType === "wearable" || rawType === "console") {
    return rawType;
  }
  return "desktop";
}

function safeTruncate(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, maxLen);
}

function safeInt(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.round(value);
}

function safePct(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.max(0, Math.min(100, Number(value.toFixed(2))));
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  const headers = corsHeaders(origin);

  try {
    const rawText = await request.text();
    if (!rawText) {
      return NextResponse.json({ error: "Empty payload" }, { status: 400, headers });
    }

    const body = JSON.parse(rawText) as {
      appId?: string;
      events?: IncomingEvent[];
    } & IncomingEvent;

    const appSlug = safeTruncate(body.appId, 120);
    if (!appSlug) {
      return NextResponse.json({ error: "Missing appId" }, { status: 400, headers });
    }

    const admin = createAdminClient();
    const { data: app, error: appError } = await admin
      .from("analytics_apps")
      .select("id, allowed_origins")
      .eq("slug", appSlug)
      .maybeSingle();

    if (appError) {
      return NextResponse.json(
        { error: "Failed to look up app" },
        { status: 500, headers },
      );
    }

    if (!app) {
      return NextResponse.json({ error: "Unknown appId" }, { status: 404, headers });
    }

    if (
      Array.isArray(app.allowed_origins) &&
      app.allowed_origins.length > 0 &&
      origin
    ) {
      const originAllowed = app.allowed_origins.some(
        (allowed: string) => allowed === "*" || allowed === origin,
      );
      if (!originAllowed) {
        return NextResponse.json(
          { error: "Origin not allowed" },
          { status: 403, headers },
        );
      }
    }

    const rawEvents: IncomingEvent[] = Array.isArray(body.events)
      ? body.events.slice(0, 50)
      : [body];

    const uaString = request.headers.get("user-agent") || "";
    const parser = new UAParser(uaString);
    const parsedBrowser = parser.getBrowser();
    const parsedOs = parser.getOS();
    const parsedDevice = parser.getDevice();

    const country =
      request.headers.get("x-vercel-ip-country") ||
      request.headers.get("cf-ipcountry") ||
      null;
    const region = request.headers.get("x-vercel-ip-country-region") || null;
    const rawCity = request.headers.get("x-vercel-ip-city");
    const city = rawCity ? decodeURIComponent(rawCity) : null;

    const rows = rawEvents
      .filter((ev) => ev && typeof ev === "object")
      .map((ev) => {
        const eventType: EventType = ALLOWED_TYPES.has(ev.eventType as EventType)
          ? (ev.eventType as EventType)
          : "pageview";

        return {
          app_id: app.id,
          event_type: eventType,
          event_name: safeTruncate(ev.eventName, 160),
          path: safeTruncate(ev.path, 500) || "/",
          url: safeTruncate(ev.url, 1500),
          title: safeTruncate(ev.title, 300),
          referrer: safeTruncate(ev.referrer, 1000),
          visitor_id: safeTruncate(ev.visitorId, 128) || "anonymous",
          session_id: safeTruncate(ev.sessionId, 128) || "session",
          user_id: safeTruncate(ev.userId, 200),
          user_email: safeTruncate(ev.userEmail, 255),
          user_traits:
            ev.userTraits && typeof ev.userTraits === "object" ? ev.userTraits : {},
          country: safeTruncate(country, 10) || "Unknown",
          region: safeTruncate(region, 80),
          city: safeTruncate(city, 120),
          browser: safeTruncate(parsedBrowser.name, 80) || "Unknown",
          browser_version: safeTruncate(parsedBrowser.version, 40),
          os: safeTruncate(parsedOs.name, 80) || "Unknown",
          os_version: safeTruncate(parsedOs.version, 40),
          device_type: normalizeDeviceType(parsedDevice.type, uaString),
          screen_width: safeInt(ev.screenWidth),
          screen_height: safeInt(ev.screenHeight),
          viewport_width: safeInt(ev.viewportWidth),
          viewport_height: safeInt(ev.viewportHeight),
          language: safeTruncate(ev.language, 40),
          timezone: safeTruncate(ev.timezone, 80),
          click_tag: safeTruncate(ev.clickTag, 40),
          click_text: safeTruncate(ev.clickText, 240),
          click_selector: safeTruncate(ev.clickSelector, 500),
          click_href: safeTruncate(ev.clickHref, 1000),
          click_x: safeInt(ev.clickX),
          click_y: safeInt(ev.clickY),
          click_x_pct: safePct(ev.clickXPct),
          click_y_pct: safePct(ev.clickYPct),
          duration_ms: safeInt(ev.durationMs),
          utm_source: safeTruncate(ev.utmSource, 120),
          utm_medium: safeTruncate(ev.utmMedium, 120),
          utm_campaign: safeTruncate(ev.utmCampaign, 120),
          props: ev.props && typeof ev.props === "object" ? ev.props : {},
        };
      });

    if (rows.length === 0) {
      return NextResponse.json({ ok: true, inserted: 0 }, { headers });
    }

    const { error: insertError } = await admin.from("analytics_events").insert(rows);

    if (insertError) {
      return NextResponse.json(
        { error: "Failed to store events" },
        { status: 500, headers },
      );
    }

    return NextResponse.json({ ok: true, inserted: rows.length }, { headers });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400, headers });
  }
}
