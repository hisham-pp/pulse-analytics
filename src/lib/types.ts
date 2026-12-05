export type EventType = "pageview" | "click" | "custom" | "leave";

export interface AnalyticsApp {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  allowed_origins: string[];
  created_at: string;
}

export interface AnalyticsEventRow {
  id: number;
  app_id: string;
  event_type: EventType;
  event_name: string | null;
  path: string;
  url: string | null;
  title: string | null;
  referrer: string | null;
  visitor_id: string;
  session_id: string;
  user_id: string | null;
  user_email: string | null;
  user_traits: Record<string, unknown>;
  country: string | null;
  region: string | null;
  city: string | null;
  browser: string | null;
  browser_version: string | null;
  os: string | null;
  os_version: string | null;
  device_type: string | null;
  screen_width: number | null;
  screen_height: number | null;
  viewport_width: number | null;
  viewport_height: number | null;
  language: string | null;
  timezone: string | null;
  click_tag: string | null;
  click_text: string | null;
  click_selector: string | null;
  click_href: string | null;
  click_x: number | null;
  click_y: number | null;
  click_x_pct: number | null;
  click_y_pct: number | null;
  duration_ms: number | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  props: Record<string, unknown>;
  created_at: string;
}

export interface BreakdownItem {
  label: string;
  count: number;
  uniqueVisitors: number;
}

export interface ClickBreakdownItem {
  selector: string;
  tag: string;
  text: string;
  path: string;
  href: string | null;
  count: number;
  uniqueVisitors: number;
}

export interface UserSummaryItem {
  identity: string;
  isIdentified: boolean;
  userEmail: string | null;
  country: string | null;
  browser: string | null;
  os: string | null;
  deviceType: string | null;
  pageviews: number;
  clicks: number;
  sessions: number;
  lastSeen: string;
}

export interface TimeSeriesPoint {
  bucket: string;
  pageviews: number;
  visitors: number;
  clicks: number;
}

export interface DashboardSummary {
  totalPageviews: number;
  uniqueVisitors: number;
  totalSessions: number;
  totalClicks: number;
  identifiedUsers: number;
  avgDurationMs: number;
  timeseries: TimeSeriesPoint[];
  topPages: BreakdownItem[];
  topClicks: ClickBreakdownItem[];
  countries: BreakdownItem[];
  browsers: BreakdownItem[];
  operatingSystems: BreakdownItem[];
  devices: BreakdownItem[];
  referrers: BreakdownItem[];
  users: UserSummaryItem[];
  recentEvents: AnalyticsEventRow[];
}
