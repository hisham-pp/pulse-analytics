export type EventType =
  | "pageview"
  | "click"
  | "custom"
  | "leave"
  | "scroll"
  | "rage_click"
  | "dead_click"
  | "outbound"
  | "download"
  | "form_submit"
  | "form_abandon"
  | "error"
  | "web_vital";

export type TimeRange = "24h" | "7d" | "30d" | "90d";
export type VisitorKindFilter = "all" | "new" | "returning" | "identified";

export interface AnalyticsFilters {
  range: TimeRange;
  country: string;
  browser: string;
  os: string;
  device: string;
  path: string;
  referrer: string;
  utmSource: string;
  eventType: string;
  eventName?: string;
  visitorType: VisitorKindFilter;
  propKey: string;
  propValue: string;
  search: string;
}

export const DEFAULT_FILTERS: AnalyticsFilters = {
  range: "7d",
  country: "",
  browser: "",
  os: "",
  device: "",
  path: "",
  referrer: "",
  utmSource: "",
  eventType: "",
  visitorType: "all",
  propKey: "",
  propValue: "",
  search: "",
};

export const PROJECT_ROLES = ["owner", "admin", "editor", "viewer"] as const;
export type ProjectRole = (typeof PROJECT_ROLES)[number];

export const INVITABLE_PROJECT_ROLES = ["admin", "editor", "viewer"] as const;
export type InvitableProjectRole = (typeof INVITABLE_PROJECT_ROLES)[number];

export interface AnalyticsApp {
  id: string;
  owner_id: string;
  name: string;
  slug: string;
  allowed_origins: string[];
  created_at: string;
  role?: ProjectRole;
}

export interface ProjectMemberItem {
  id: string;
  appId: string;
  userId: string;
  email: string;
  role: ProjectRole;
  invitedBy: string | null;
  invitedByEmail: string | null;
  createdAt: string;
  updatedAt: string;
  isOwner: boolean;
}

export interface ProjectMembersResponse {
  appId: string;
  currentUserId: string;
  currentUserRole: ProjectRole;
  members: ProjectMemberItem[];
}

export interface AnalyticsEventRow {
  id: number;
  app_id: string;
  event_type: EventType;
  event_name: string | null;
  path: string;
  query: string | null;
  query_params: Record<string, unknown>;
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
  active_ms: number | null;
  scroll_depth: number | null;
  is_outbound: boolean | null;
  metric_name: string | null;
  metric_value: number | null;
  metric_rating: "good" | "needs-improvement" | "poor" | null;
  error_message: string | null;
  error_stack: string | null;
  form_id: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  props: Record<string, unknown>;
  created_at: string;
}

export interface AnalyticsSessionRow {
  app_id: string;
  session_id: string;
  visitor_id: string;
  user_id: string | null;
  user_email: string | null;
  started_at: string;
  ended_at: string;
  entry_page: string;
  exit_page: string;
  page_depth: number;
  total_events: number;
  click_count: number;
  friction_count: number;
  error_count: number;
  is_bounce: boolean;
  duration_ms: number;
  active_ms: number;
  idle_ms: number;
  max_scroll_depth: number;
  country: string | null;
  browser: string | null;
  os: string | null;
  device_type: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  is_returning_visitor: boolean;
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

export interface FrictionItem {
  signal: "rage_click" | "dead_click";
  selector: string;
  tag: string;
  text: string;
  path: string;
  count: number;
  uniqueVisitors: number;
  lastSeen: string;
}

export interface HeatmapPoint {
  path: string;
  deviceType: string;
  xPct: number;
  yPct: number;
  count: number;
  rageCount: number;
  deadCount: number;
  topTag: string;
  topText: string;
  topSelector: string;
}

export interface ScrollPageItem {
  path: string;
  pageviews: number;
  reach25: number;
  reach50: number;
  reach75: number;
  reach100: number;
  avgMaxScroll: number;
  avgActiveMs: number;
  avgTotalMs: number;
}

export interface WebVitalSummaryItem {
  metric: "LCP" | "INP" | "CLS" | "TTFB";
  p75: number;
  rating: "good" | "needs-improvement" | "poor";
  samples: number;
}

export interface RouteWebVitalsItem {
  path: string;
  lcpP75: number | null;
  inpP75: number | null;
  clsP75: number | null;
  ttfbP75: number | null;
  samples: number;
}

export interface ErrorSummaryItem {
  name: string;
  message: string;
  path: string;
  count: number;
  uniqueVisitors: number;
  lastSeen: string;
  stack: string | null;
}

export interface FormSummaryItem {
  formId: string;
  path: string;
  submits: number;
  abandons: number;
  completionRate: number;
}

export interface OutboundSummaryItem {
  kind: "outbound" | "download";
  href: string;
  text: string;
  path: string;
  count: number;
  uniqueVisitors: number;
}

export interface SpecialEventDefinition {
  id: string;
  app_id: string;
  event_key: string;
  name: string;
  description: string | null;
  icon: string;
  color: string;
  category: string;
  is_goal: boolean;
  expected_props: string[];
  created_at: string;
  updated_at: string;
}

export interface CustomEventSummaryItem {
  eventName: string;
  count: number;
  uniqueVisitors: number;
  sessions: number;
  sampleProps: Record<string, unknown>;
  propKeys: string[];
  topPaths: Array<{ path: string; count: number }>;
  lastSeen: string;
}

export interface UtmAttributionItem {
  source: string;
  medium: string;
  campaign: string;
  sessions: number;
  visitors: number;
  bounceRate: number;
  avgDepth: number;
}

export interface ActivityPoint {
  day: string;
  dau: number;
  wau: number;
  mau: number;
}

export interface CohortRow {
  cohortWeek: string;
  cohortSize: number;
  retention: Record<string, number>;
}

export interface PathTransitionEdge {
  fromPath: string;
  toPath: string;
  count: number;
  uniqueVisitors: number;
}

export interface FunnelStepConfig {
  id: string;
  label: string;
  matchType: "path" | "event" | "click";
  value: string;
}

export interface FunnelStepResult {
  step: number;
  label: string;
  matchType: "path" | "event" | "click";
  value: string;
  sessions: number;
  conversionPct: number;
  dropOffPct: number;
  avgStepSeconds: number;
}

export interface UserSummaryItem {
  identity: string;
  visitorIds: string[];
  isIdentified: boolean;
  userEmail: string | null;
  country: string | null;
  browser: string | null;
  os: string | null;
  deviceType: string | null;
  isReturning: boolean;
  pageviews: number;
  clicks: number;
  frictionCount: number;
  errorCount: number;
  sessions: number;
  totalActiveMs: number;
  maxScrollDepth: number;
  lastSeen: string;
}

export interface TimeSeriesPoint {
  bucket: string;
  pageviews: number;
  visitors: number;
  clicks: number;
  errors: number;
  customEvents: number;
}

export interface HourlyActivityPoint {
  hour: number;
  label: string;
  pageviews: number;
  clicks: number;
  events: number;
  visitors: number;
}

export interface WeekdayHourCell {
  dayIndex: number;
  dayLabel: string;
  hour: number;
  events: number;
  pageviews: number;
}

export interface EventTypeBreakdownItem {
  eventType: string;
  count: number;
  uniqueVisitors: number;
}

export interface FilterFacets {
  countries: string[];
  browsers: string[];
  operatingSystems: string[];
  devices: string[];
  paths: string[];
  utmSources: string[];
  eventNames: string[];
  propKeys: string[];
}

export interface DashboardSummary {
  totalPageviews: number;
  uniqueVisitors: number;
  totalSessions: number;
  totalClicks: number;
  identifiedUsers: number;
  avgDurationMs: number;
  avgActiveMs: number;
  avgIdleMs: number;
  bounceRate: number;
  avgSessionDepth: number;
  newVisitors: number;
  returningVisitors: number;
  rageClickCount: number;
  deadClickCount: number;
  errorCount: number;
  timeseries: TimeSeriesPoint[];
  hourlyActivity: HourlyActivityPoint[];
  weekdayHourHeatmap: WeekdayHourCell[];
  eventTypeBreakdown: EventTypeBreakdownItem[];
  topPages: BreakdownItem[];
  entryPages: BreakdownItem[];
  exitPages: BreakdownItem[];
  topClicks: ClickBreakdownItem[];
  countries: BreakdownItem[];
  browsers: BreakdownItem[];
  operatingSystems: BreakdownItem[];
  devices: BreakdownItem[];
  referrers: BreakdownItem[];
  utmAttribution: UtmAttributionItem[];
  activitySeries: ActivityPoint[];
  cohorts: CohortRow[];
  pathTransitions: PathTransitionEdge[];
  scrollByPage: ScrollPageItem[];
  frictionItems: FrictionItem[];
  heatmapPoints: HeatmapPoint[];
  webVitals: WebVitalSummaryItem[];
  routeWebVitals: RouteWebVitalsItem[];
  errors: ErrorSummaryItem[];
  forms: FormSummaryItem[];
  outboundAndDownloads: OutboundSummaryItem[];
  customEvents: CustomEventSummaryItem[];
  totalCustomEvents: number;
  uniqueCustomVisitors: number;
  goalConversionSessions: number;
  goalConversionRate: number;
  users: UserSummaryItem[];
  recentEvents: AnalyticsEventRow[];
  facets: FilterFacets;
}

export interface PaginatedEventsResponse {
  events: AnalyticsEventRow[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface JourneySession extends AnalyticsSessionRow {
  events: AnalyticsEventRow[];
}

export interface JourneyTimelineResponse {
  identity: string;
  userEmail: string | null;
  isIdentified: boolean;
  firstSeen: string;
  lastSeen: string;
  visitorIds: string[];
  traits: Record<string, unknown>;
  summary: {
    totalSessions: number;
    totalPageviews: number;
    totalClicks: number;
    totalFriction: number;
    totalErrors: number;
    totalActiveMs: number;
    totalDurationMs: number;
    avgScrollDepth: number;
  };
  sessions: JourneySession[];
}
