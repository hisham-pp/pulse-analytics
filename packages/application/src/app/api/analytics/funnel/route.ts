import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { RANGE_MS } from "@/lib/analytics-aggregate";
import type { FunnelStepConfig, FunnelStepResult, TimeRange } from "@/lib/types";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    appId?: string;
    range?: TimeRange;
    steps?: FunnelStepConfig[];
    country?: string;
    browser?: string;
    os?: string;
    device?: string;
    utmSource?: string;
    propKey?: string;
    propValue?: string;
  };

  if (!body.appId || !Array.isArray(body.steps) || body.steps.length === 0) {
    return NextResponse.json(
      { error: "appId and non-empty steps are required" },
      { status: 400 },
    );
  }

  const rangeMs = RANGE_MS[body.range ?? "7d"] ?? RANGE_MS["7d"];
  const since = new Date(Date.now() - rangeMs).toISOString();
  const propsFilter =
    body.propKey && body.propValue
      ? { [body.propKey]: body.propValue }
      : null;

  const { data, error } = await supabase.rpc("get_analytics_funnel", {
    p_app_id: body.appId,
    p_since: since,
    p_steps: body.steps.map((s) => ({
      label: s.label,
      matchType: s.matchType,
      value: s.value,
    })),
    p_country: body.country || null,
    p_browser: body.browser || null,
    p_os: body.os || null,
    p_device: body.device || null,
    p_utm_source: body.utmSource || null,
    p_props_filter: propsFilter,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    steps: (Array.isArray(data) ? data : []) as FunnelStepResult[],
  });
}
