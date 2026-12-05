import { createClient } from "@/lib/supabase/server";
import { normalizeReferrerHost } from "@/lib/analytics-aggregate";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const appId = req.nextUrl.searchParams.get("appId");
  const range = req.nextUrl.searchParams.get("range") || "7d";

  if (!appId) {
    return NextResponse.json({ error: "Missing appId" }, { status: 400 });
  }

  const rangeDays: Record<string, number> = {
    "24h": 1,
    "7d": 7,
    "30d": 30,
    "90d": 90,
  };
  const days = rangeDays[range] ?? 7;

  try {
    const { data: countries } = await supabase
      .from("analytics_events")
      .select("country")
      .eq("app_id", appId)
      .gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .not("country", "is", null)
      .order("country");

    const { data: browsers } = await supabase
      .from("analytics_events")
      .select("browser")
      .eq("app_id", appId)
      .gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .not("browser", "is", null)
      .order("browser");

    const { data: devices } = await supabase
      .from("analytics_events")
      .select("device_type")
      .eq("app_id", appId)
      .gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .not("device_type", "is", null)
      .order("device_type");

    const { data: utmSources } = await supabase
      .from("analytics_events")
      .select("utm_source")
      .eq("app_id", appId)
      .gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .not("utm_source", "is", null)
      .order("utm_source");

    const { data: operatingSystems } = await supabase
      .from("analytics_events")
      .select("os")
      .eq("app_id", appId)
      .gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .not("os", "is", null)
      .order("os");

    const { data: paths } = await supabase
      .from("analytics_events")
      .select("path, referrer, url")
      .eq("app_id", appId)
      .eq("event_type", "pageview")
      .gte("created_at", new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString())
      .order("path");

    const uniqueCountries = Array.from(new Set(countries?.map((r) => r.country).filter(Boolean)));
    const uniqueBrowsers = Array.from(new Set(browsers?.map((r) => r.browser).filter(Boolean)));
    const uniqueOperatingSystems = Array.from(new Set(operatingSystems?.map((r) => r.os).filter(Boolean)));
    const uniqueDevices = Array.from(new Set(devices?.map((r) => r.device_type).filter(Boolean)));
    const uniqueUtmSources = Array.from(new Set(utmSources?.map((r) => r.utm_source).filter(Boolean)));
    const uniquePaths = Array.from(new Set(paths?.map((r) => r.path).filter(Boolean)));
    const uniqueReferrers = Array.from(
      new Set(paths?.map((r) => normalizeReferrerHost(r.referrer, r.url)).filter(Boolean)),
    ).sort();

    return NextResponse.json({
      countries: uniqueCountries,
      browsers: uniqueBrowsers,
      operatingSystems: uniqueOperatingSystems,
      devices: uniqueDevices,
      utmSources: uniqueUtmSources,
      paths: uniquePaths,
      referrers: uniqueReferrers,
    });
  } catch (error) {
    console.error("Failed to fetch filter options:", error);
    return NextResponse.json(
      { error: "Failed to fetch filters" },
      { status: 500 }
    );
  }
}
