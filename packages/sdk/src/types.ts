export type AnalyticsEventType =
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

export interface AnalyticsProps {
  /** Registered app slug from your Pulse Analytics dashboard */
  appId: string;
  /** Full URL to your Pulse Analytics /api/collect endpoint */
  endpoint: string;
  /** Optional authenticated user ID from your host app */
  userId?: string | null;
  /** Optional authenticated user email */
  userEmail?: string | null;
  /** Optional custom user traits */
  userTraits?: Record<string, unknown>;
  /** Automatically track pageviews & SPA route changes (default: true) */
  trackPageviews?: boolean;
  /** Automatically track clicks with element & coordinate metadata (default: true) */
  trackClicks?: boolean;
  /** Track 25/50/75/100% scroll-depth milestones per pageview (default: true) */
  trackScrollDepth?: boolean;
  /** Track active engaged time vs. idle time (default: true) */
  trackEngagement?: boolean;
  /** Detect rage clicks and dead clicks (default: true) */
  trackFriction?: boolean;
  /** Automatically track outbound links and file downloads (default: true) */
  trackOutbound?: boolean;
  /** Track form submissions and form abandonment without capturing input values (default: true) */
  trackForms?: boolean;
  /** Capture uncaught JS errors and unhandled promise rejections (default: true) */
  trackErrors?: boolean;
  /** Capture Core Web Vitals (LCP, INP, CLS, TTFB) (default: true) */
  trackWebVitals?: boolean;
  /** Automatically track clicks/forms with data-pulse-event attributes (default: true) */
  trackSpecialAttributes?: boolean;
  /** Debounce window (ms) for batching telemetry via fetchLater (default: 2000) */
  batchWindowMs?: number;
  /** Disable tracking in local dev or when opted out (default: false) */
  disabled?: boolean;
}

export interface TrackEventOptions {
  /** Override route path for this event */
  path?: string;
  /** Override full URL for this event */
  url?: string;
  /** Override document title for this event */
  title?: string;
  /** Send immediately instead of waiting for the batch window */
  immediate?: boolean;
  /** Force-flush the telemetry queue immediately after enqueueing */
  flush?: boolean;
  /** Fire at most once per browser session */
  oncePerSession?: boolean;
  /** Custom session deduplication key (implies oncePerSession behavior) */
  dedupeKey?: string;
}

export interface SpecialEventTracker<
  TProps extends Record<string, unknown> = Record<string, unknown>,
> {
  (props?: TProps, options?: TrackEventOptions): void;
  /** Track immediately without waiting for the batch window */
  immediate: (
    props?: TProps,
    options?: Omit<TrackEventOptions, "immediate">,
  ) => void;
  /** Track at most once per browser session */
  once: (
    props?: TProps,
    options?: Omit<TrackEventOptions, "oncePerSession">,
  ) => void;
  /** Configured special event identifier */
  readonly eventName: string;
}

export interface InternalConfig {
  appId: string;
  endpoint: string;
  userId?: string | null;
  userEmail?: string | null;
  userTraits?: Record<string, unknown>;
  batchWindowMs: number;
}

export interface EventPayload {
  eventType: AnalyticsEventType;
  eventName?: string;
  path?: string;
  query?: string;
  queryParams?: Record<string, string | string[]>;
  url?: string;
  title?: string;
  referrer?: string;
  clickTag?: string;
  clickText?: string;
  clickSelector?: string;
  clickHref?: string;
  clickX?: number;
  clickY?: number;
  clickXPct?: number;
  clickYPct?: number;
  durationMs?: number;
  activeMs?: number;
  scrollDepth?: number;
  isOutbound?: boolean;
  metricName?: string;
  metricValue?: number;
  metricRating?: string;
  errorMessage?: string;
  errorStack?: string;
  formId?: string;
  props?: Record<string, unknown>;
  [key: string]: unknown;
}
