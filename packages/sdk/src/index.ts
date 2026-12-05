"use client";

import { useEffect, useRef } from "react";
import { onCLS, onINP, onLCP, onTTFB, type Metric } from "web-vitals";
import {
  classifyAnchorClick,
  extractDeclarativeSpecialEvent,
  getClickLabel,
  getCssSelector,
  getFieldDescriptor,
  getFormIdentifier,
  getScrollPercent,
  INTERACTIVE_SELECTOR,
  parseQueryParams,
} from "./dom";
import { enqueueEvent, flushTelemetryQueue } from "./transport";
import type {
  AnalyticsProps,
  EventPayload,
  InternalConfig,
  SpecialEventTracker,
  TrackEventOptions,
} from "./types";

export type {
  AnalyticsEventType,
  AnalyticsProps,
  SpecialEventTracker,
  TrackEventOptions,
} from "./types";

interface RouteSnapshot {
  routeKey: string;
  path: string;
  query?: string;
  queryParams?: Record<string, string | string[]>;
  url: string;
  title: string;
}

interface ClickSample {
  ts: number;
  x: number;
  y: number;
  selector: string;
  reported: boolean;
}

interface FormTrackerState {
  formId: string;
  fieldsTouched: Set<string>;
  fieldCount: number;
  startedAt: number;
  submitted: boolean;
  abandonedReported: boolean;
}

const IDLE_THRESHOLD_MS = 30_000;
const RAGE_WINDOW_MS = 1_000;
const RAGE_MIN_CLICKS = 3;
const RAGE_RADIUS_PX = 32;
const DEAD_CLICK_OBSERVE_MS = 350;
const SCROLL_MILESTONES = [25, 50, 75, 100] as const;
const MAX_PENDING_MANUAL_EVENTS = 50;

interface PendingManualEvent {
  payload: EventPayload;
  immediate: boolean;
  flush: boolean;
}

let activeConfig: InternalConfig | null = null;
let vitalsRegistered = false;
let currentVitalPath = "/";
const pendingManualEvents: PendingManualEvent[] = [];
const sessionOnceKeys = new Set<string>();

function sanitizeProps(
  props?: Record<string, unknown>,
): Record<string, unknown> {
  if (!props || typeof props !== "object" || Array.isArray(props)) {
    return {};
  }
  return props;
}

function claimSessionOnce(key: string): boolean {
  if (sessionOnceKeys.has(key)) return false;
  try {
    const storageKey = `__pulse_once:${key}`;
    if (window.sessionStorage.getItem(storageKey)) {
      sessionOnceKeys.add(key);
      return false;
    }
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // Fallback to in-memory deduplication when sessionStorage is unavailable
  }
  sessionOnceKeys.add(key);
  return true;
}

function emitCustomPayload(
  payload: EventPayload,
  options?: TrackEventOptions,
) {
  if (typeof window === "undefined") return;

  if (options?.oncePerSession || options?.dedupeKey) {
    const dedupe = options.dedupeKey || payload.eventName || "custom";
    if (!claimSessionOnce(dedupe)) return;
  }

  const immediate = Boolean(options?.immediate || options?.flush);
  const flush = Boolean(options?.flush);

  if (!activeConfig) {
    if (pendingManualEvents.length < MAX_PENDING_MANUAL_EVENTS) {
      pendingManualEvents.push({ payload, immediate, flush });
    }
    return;
  }

  enqueueEvent(activeConfig, payload, immediate);
  if (flush) {
    flushTelemetryQueue();
  }
}

/** Manually track a custom/special event from anywhere in your app */
export function trackEvent(
  eventName: string,
  props?: Record<string, unknown>,
  options?: TrackEventOptions,
) {
  const normalized =
    typeof eventName === "string" ? eventName.trim().slice(0, 160) : "";
  if (!normalized) return;

  emitCustomPayload(
    {
      eventType: "custom",
      eventName: normalized,
      path: options?.path,
      url: options?.url,
      title: options?.title,
      props: sanitizeProps(props),
    },
    options,
  );
}

/** Semantic helper to track a configured special event by its project event ID */
export function trackSpecialEvent<
  TProps extends Record<string, unknown> = Record<string, unknown>,
>(eventId: string, props?: TProps, options?: TrackEventOptions) {
  trackEvent(eventId, props, options);
}

/** Create a reusable typed tracker for a configured special event (e.g. "image_scanning") */
export function createEventTracker<
  TProps extends Record<string, unknown> = Record<string, unknown>,
>(
  eventId: string,
  defaultProps?: Partial<TProps>,
  defaultOptions?: TrackEventOptions,
): SpecialEventTracker<TProps> {
  const normalized =
    typeof eventId === "string" ? eventId.trim().slice(0, 160) : "";

  const tracker = ((props?: TProps, options?: TrackEventOptions) => {
    const mergedProps =
      defaultProps || props
        ? { ...(defaultProps ?? {}), ...(props ?? {}) }
        : undefined;
    const mergedOptions =
      defaultOptions || options
        ? { ...(defaultOptions ?? {}), ...(options ?? {}) }
        : undefined;
    trackEvent(normalized, mergedProps, mergedOptions);
  }) as SpecialEventTracker<TProps>;

  tracker.immediate = (props, options) => {
    tracker(props, { ...(options ?? {}), immediate: true });
  };

  tracker.once = (props, options) => {
    tracker(props, { ...(options ?? {}), oncePerSession: true });
  };

  Object.defineProperty(tracker, "eventName", {
    value: normalized,
    writable: false,
    enumerable: true,
  });

  return tracker;
}

/** Associate the current visitor with an authenticated user */
export function identifyUser(
  userId: string,
  traits?: { email?: string; [key: string]: unknown },
) {
  if (!activeConfig) return;
  activeConfig.userId = userId;
  if (traits?.email) activeConfig.userEmail = traits.email;
  if (traits) activeConfig.userTraits = traits;
}

/** Force-flush any batched events immediately */
export function flushAnalytics() {
  flushTelemetryQueue();
}

export function Analytics({
  appId,
  endpoint,
  userId,
  userEmail,
  userTraits,
  trackPageviews = true,
  trackClicks = true,
  trackScrollDepth = true,
  trackEngagement = true,
  trackFriction = true,
  trackOutbound = true,
  trackForms = true,
  trackErrors = true,
  trackWebVitals = true,
  trackSpecialAttributes = true,
  batchWindowMs = 2000,
  disabled = false,
}: AnalyticsProps) {
  const configRef = useRef<InternalConfig>({
    appId,
    endpoint,
    userId,
    userEmail,
    userTraits,
    batchWindowMs,
  });

  useEffect(() => {
    const nextConfig: InternalConfig = {
      appId,
      endpoint,
      userId,
      userEmail,
      userTraits,
      batchWindowMs,
    };
    configRef.current = nextConfig;
    activeConfig = disabled ? null : nextConfig;
  }, [appId, endpoint, userId, userEmail, userTraits, batchWindowMs, disabled]);

  useEffect(() => {
    if (disabled || typeof window === "undefined") {
      activeConfig = null;
      return;
    }

    const getConfig = () => configRef.current;
    activeConfig = configRef.current;

    if (pendingManualEvents.length > 0) {
      const buffered = pendingManualEvents.splice(0, pendingManualEvents.length);
      let shouldFlush = false;
      for (const item of buffered) {
        enqueueEvent(getConfig(), item.payload, item.immediate);
        if (item.flush) shouldFlush = true;
      }
      if (shouldFlush) {
        flushTelemetryQueue();
      }
    }

    let activeRoute: RouteSnapshot | null = null;
    const initialPath = window.location.pathname;
    let pageStartTs = Date.now();
    let activeAccumMs = 0;
    let lastTickTs = Date.now();
    let lastInteractionTs = Date.now();
    let lastMouseTs = 0;
    let maxScrollDepth = 0;
    const sentMilestones = new Set<number>();
    let titleTimer: number | null = null;
    let titleRaf: number | null = null;
    let initialScrollTimer: number | null = null;
    let pendingPageviewEmit: (() => void) | null = null;
    let leaveSentForRoute = false;

    const recentClicks: ClickSample[] = [];
    const trackedForms = new Map<HTMLFormElement, FormTrackerState>();
    const reportedErrors = new Set<string>();
    const deadClickCleanups = new Set<() => void>();

    const updateActiveTime = () => {
      const now = Date.now();
      const dt = Math.min(Math.max(0, now - lastTickTs), 1500);
      if (
        trackEngagement &&
        document.visibilityState === "visible" &&
        now - lastInteractionTs <= IDLE_THRESHOLD_MS
      ) {
        activeAccumMs += dt;
      }
      lastTickTs = now;
    };

    const markInteraction = () => {
      const now = Date.now();
      updateActiveTime();
      lastInteractionTs = now;
    };

    const handleMouseMove = () => {
      const now = Date.now();
      if (now - lastMouseTs < 500) return;
      lastMouseTs = now;
      markInteraction();
    };

    const cancelPendingTitleTimer = () => {
      if (titleRaf !== null) {
        window.cancelAnimationFrame(titleRaf);
        titleRaf = null;
      }
      if (titleTimer !== null) {
        window.clearTimeout(titleTimer);
        titleTimer = null;
      }
      if (initialScrollTimer !== null) {
        window.clearTimeout(initialScrollTimer);
        initialScrollTimer = null;
      }
    };

    const emitAbandonedForms = (snapshot: RouteSnapshot, immediate: boolean) => {
      if (!trackForms) return;
      for (const state of trackedForms.values()) {
        if (
          !state.submitted &&
          !state.abandonedReported &&
          state.fieldsTouched.size > 0
        ) {
          state.abandonedReported = true;
          enqueueEvent(
            getConfig(),
            {
              eventType: "form_abandon",
              eventName: state.formId,
              formId: state.formId,
              path: snapshot.path,
              query: snapshot.query,
              queryParams: snapshot.queryParams,
              url: snapshot.url,
              title: document.title || snapshot.title,
              durationMs: Math.max(0, Date.now() - state.startedAt),
              props: {
                formId: state.formId,
                fieldsTouchedCount: state.fieldsTouched.size,
                fieldCount: state.fieldCount,
                fieldsTouched: Array.from(state.fieldsTouched).slice(0, 20),
              },
            },
            immediate,
          );
        }
      }
    };

    const finalizeRouteLeave = (immediate: boolean) => {
      if (!activeRoute || leaveSentForRoute) return;
      if (pendingPageviewEmit) {
        const flushPv = pendingPageviewEmit;
        pendingPageviewEmit = null;
        flushPv();
      }
      leaveSentForRoute = true;
      updateActiveTime();

      const durationMs = Math.max(0, Date.now() - pageStartTs);
      const activeMs = Math.min(durationMs, Math.round(activeAccumMs));

      if (trackScrollDepth) {
        const doc = document.documentElement;
        const scrollHeight = Math.max(
          doc?.scrollHeight || 0,
          document.body?.scrollHeight || 0,
          1,
        );
        if (scrollHeight <= (window.innerHeight || 0) && activeMs > 300) {
          maxScrollDepth = Math.max(maxScrollDepth, 100);
        } else {
          maxScrollDepth = Math.max(maxScrollDepth, getScrollPercent());
        }
        checkScrollMilestones();
      }

      emitAbandonedForms(activeRoute, immediate);

      if (durationMs > 200) {
        enqueueEvent(
          getConfig(),
          {
            eventType: "leave",
            path: activeRoute.path,
            query: activeRoute.query,
            queryParams: activeRoute.queryParams,
            url: activeRoute.url,
            title: document.title || activeRoute.title,
            durationMs,
            activeMs: trackEngagement ? activeMs : undefined,
            scrollDepth: trackScrollDepth ? maxScrollDepth : undefined,
          },
          immediate,
        );
      }
    };

    const resetPageState = (url: URL): RouteSnapshot => {
      pageStartTs = Date.now();
      activeAccumMs = 0;
      lastTickTs = Date.now();
      lastInteractionTs = Date.now();
      maxScrollDepth = 0;
      sentMilestones.clear();
      recentClicks.length = 0;
      trackedForms.clear();
      leaveSentForRoute = false;

      const snapshot: RouteSnapshot = {
        routeKey: url.pathname + url.search,
        path: url.pathname,
        query: url.search || undefined,
        queryParams: url.search ? parseQueryParams(url.searchParams) : undefined,
        url: url.href,
        title: document.title,
      };
      activeRoute = snapshot;
      currentVitalPath = snapshot.path;
      return snapshot;
    };

    // Scroll-depth milestone tracking
    let scrollThrottleTimer: number | null = null;
    const checkScrollMilestones = () => {
      if (!trackScrollDepth || !activeRoute) return;
      const pct = getScrollPercent();
      maxScrollDepth = Math.max(maxScrollDepth, pct);

      for (const milestone of SCROLL_MILESTONES) {
        if (pct >= milestone && !sentMilestones.has(milestone)) {
          sentMilestones.add(milestone);
          updateActiveTime();
          enqueueEvent(getConfig(), {
            eventType: "scroll",
            eventName: `scroll_${milestone}`,
            scrollDepth: milestone,
            activeMs: trackEngagement ? Math.round(activeAccumMs) : undefined,
            path: activeRoute.path,
            query: activeRoute.query,
            queryParams: activeRoute.queryParams,
            url: activeRoute.url,
          });
        }
      }
    };

    const recordPageview = (deferMs: number) => {
      const url = new URL(window.location.href);
      const routeKey = url.pathname + url.search;
      if (activeRoute && routeKey === activeRoute.routeKey) return;

      cancelPendingTitleTimer();

      if (activeRoute) {
        finalizeRouteLeave(false);
      }

      const snapshot = resetPageState(url);

      if (trackScrollDepth) {
        initialScrollTimer = window.setTimeout(() => {
          initialScrollTimer = null;
          checkScrollMilestones();
        }, 400);
      }

      if (!trackPageviews) return;

      const emitPageview = () => {
        pendingPageviewEmit = null;
        snapshot.title = document.title;
        enqueueEvent(getConfig(), {
          eventType: "pageview",
          path: snapshot.path,
          query: snapshot.query,
          queryParams: snapshot.queryParams,
          url: snapshot.url,
          title: snapshot.title,
        });
      };

      if (deferMs <= 0) {
        emitPageview();
        return;
      }

      pendingPageviewEmit = emitPageview;
      titleRaf = window.requestAnimationFrame(() => {
        titleRaf = null;
        titleTimer = window.setTimeout(() => {
          titleTimer = null;
          emitPageview();
        }, deferMs);
      });
    };

    // Initial route snapshot & pageview
    recordPageview(50);

    // Engagement ticker & interaction listeners
    const engagementInterval = trackEngagement
      ? window.setInterval(updateActiveTime, 1000)
      : null;

    if (trackEngagement) {
      window.addEventListener("pointerdown", markInteraction, { passive: true });
      window.addEventListener("keydown", markInteraction, { passive: true });
      window.addEventListener("touchstart", markInteraction, { passive: true });
      window.addEventListener("wheel", markInteraction, { passive: true });
      window.addEventListener("mousemove", handleMouseMove, { passive: true });
    }

    const handleScroll = () => {
      if (trackEngagement) markInteraction();
      if (!trackScrollDepth || scrollThrottleTimer !== null) return;
      scrollThrottleTimer = window.setTimeout(() => {
        scrollThrottleTimer = null;
        checkScrollMilestones();
      }, 150);
    };

    if (trackScrollDepth || trackEngagement) {
      window.addEventListener("scroll", handleScroll, { passive: true });
    }

    // History & lifecycle tracking
    const origPushState = window.history.pushState;
    const origReplaceState = window.history.replaceState;

    const handlePopState = () => recordPageview(140);
    const handlePageHide = () => {
      finalizeRouteLeave(true);
      flushTelemetryQueue();
    };
    const handleVisibilityChange = () => {
      updateActiveTime();
      if (document.visibilityState === "hidden") {
        finalizeRouteLeave(true);
        flushTelemetryQueue();
      } else {
        leaveSentForRoute = false;
        pageStartTs = Date.now();
        activeAccumMs = 0;
        lastTickTs = Date.now();
        lastInteractionTs = Date.now();
      }
    };

    if (trackPageviews || trackEngagement || trackForms || trackScrollDepth) {
      window.history.pushState = function (...args) {
        origPushState.apply(this, args);
        recordPageview(140);
      };
      window.history.replaceState = function (...args) {
        origReplaceState.apply(this, args);
        recordPageview(140);
      };
      window.addEventListener("popstate", handlePopState);
      window.addEventListener("pagehide", handlePageHide);
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    // Click, Outbound, Download, Rage Click & Dead Click handling
    const handleClick = (event: MouseEvent) => {
      if (trackEngagement) markInteraction();
      const target = event.target as Element | null;
      if (!target) return;

      const interactiveEl = target.closest(INTERACTIVE_SELECTOR) ?? target;
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const clickX = Math.round(event.clientX);
      const clickY = Math.round(event.clientY);
      const clickXPct = Number(((event.clientX / vw) * 100).toFixed(2));
      const clickYPct = Number(((event.clientY / vh) * 100).toFixed(2));
      const clickTag = interactiveEl.tagName.toLowerCase();
      const clickText = getClickLabel(interactiveEl);
      const clickSelector = getCssSelector(interactiveEl);
      const anchor = target.closest("a");

      let anchorInfo: ReturnType<typeof classifyAnchorClick> = null;
      if (anchor instanceof HTMLAnchorElement) {
        anchorInfo = classifyAnchorClick(anchor);
      }

      if (trackOutbound && anchorInfo) {
        if (anchorInfo.kind === "download") {
          enqueueEvent(getConfig(), {
            eventType: "download",
            eventName: anchorInfo.filename,
            clickTag,
            clickText,
            clickSelector,
            clickHref: anchorInfo.href,
            clickX,
            clickY,
            clickXPct,
            clickYPct,
            isOutbound: anchorInfo.isExternal,
            props: {
              filename: anchorInfo.filename,
              extension: anchorInfo.extension,
              targetHost: anchorInfo.targetHost,
            },
          });
        } else if (anchorInfo.kind === "outbound") {
          enqueueEvent(getConfig(), {
            eventType: "outbound",
            eventName: anchorInfo.targetHost,
            clickTag,
            clickText,
            clickSelector,
            clickHref: anchorInfo.href,
            clickX,
            clickY,
            clickXPct,
            clickYPct,
            isOutbound: true,
            props: {
              targetHost: anchorInfo.targetHost,
              targetOrigin: anchorInfo.targetOrigin,
              targetPath: anchorInfo.targetPath,
            },
          });
        }
      }

      if (trackClicks) {
        enqueueEvent(getConfig(), {
          eventType: "click",
          clickTag,
          clickText,
          clickSelector,
          clickHref: anchor?.getAttribute("href") ?? undefined,
          clickX,
          clickY,
          clickXPct,
          clickYPct,
          isOutbound: anchorInfo?.isExternal ?? undefined,
        });
      }

      if (trackSpecialAttributes) {
        const specialEl = target.closest("[data-pulse-event]");
        if (specialEl && !(specialEl instanceof HTMLFormElement)) {
          const special = extractDeclarativeSpecialEvent(specialEl);
          if (special) {
            emitCustomPayload(
              {
                eventType: "custom",
                eventName: special.eventName,
                clickTag,
                clickText,
                clickSelector,
                clickHref: anchor?.getAttribute("href") ?? undefined,
                clickX,
                clickY,
                clickXPct,
                clickYPct,
                props: special.props,
              },
              {
                immediate: special.immediate,
                oncePerSession: special.oncePerSession,
              },
            );
          }
        }
      }

      // Rage Click detection
      if (trackFriction) {
        const now = Date.now();
        while (recentClicks.length > 0 && now - recentClicks[0].ts > RAGE_WINDOW_MS) {
          recentClicks.shift();
        }

        const sample: ClickSample = {
          ts: now,
          x: clickX,
          y: clickY,
          selector: clickSelector,
          reported: false,
        };
        recentClicks.push(sample);

        const cluster = recentClicks.filter(
          (c) =>
            (c.selector === sample.selector &&
              Math.hypot(c.x - sample.x, c.y - sample.y) <= 80) ||
            Math.hypot(c.x - sample.x, c.y - sample.y) <= RAGE_RADIUS_PX,
        );

        if (
          cluster.length >= RAGE_MIN_CLICKS &&
          !cluster.some((c) => c.reported)
        ) {
          for (const c of cluster) c.reported = true;
          enqueueEvent(getConfig(), {
            eventType: "rage_click",
            eventName: "rage_click",
            clickTag,
            clickText,
            clickSelector,
            clickX,
            clickY,
            clickXPct,
            clickYPct,
            props: {
              clickCount: cluster.length,
              windowMs: RAGE_WINDOW_MS,
            },
          });
        }

        // Dead Click detection: non-interactive target with no navigation, text selection, or DOM mutation
        const isRootSurface =
          target === document.body || target === document.documentElement;
        const isInteractive = Boolean(target.closest(INTERACTIVE_SELECTOR));
        const hasTextSelection = Boolean(window.getSelection()?.toString().trim());

        if (!isRootSurface && !isInteractive && !hasTextSelection && document.body) {
          const startHref = window.location.href;
          let domMutated = false;

          const observer = new MutationObserver(() => {
            domMutated = true;
          });
          observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            characterData: true,
          });

          const timerId = window.setTimeout(() => {
            observer.disconnect();
            deadClickCleanups.delete(cleanupDeadClick);
            if (!domMutated && window.location.href === startHref) {
              enqueueEvent(getConfig(), {
                eventType: "dead_click",
                eventName: "dead_click",
                clickTag: target.tagName.toLowerCase(),
                clickText: getClickLabel(target),
                clickSelector: getCssSelector(target),
                clickX,
                clickY,
                clickXPct,
                clickYPct,
              });
            }
          }, DEAD_CLICK_OBSERVE_MS);

          const cleanupDeadClick = () => {
            window.clearTimeout(timerId);
            observer.disconnect();
          };
          deadClickCleanups.add(cleanupDeadClick);
        }
      }
    };

    if (trackClicks || trackFriction || trackOutbound || trackSpecialAttributes) {
      document.addEventListener("click", handleClick, { capture: true });
    }

    // Form submit & abandonment tracking (never reading input values)
    const ensureFormState = (form: HTMLFormElement): FormTrackerState => {
      let state = trackedForms.get(form);
      if (!state) {
        const fieldCount = form.querySelectorAll(
          "input:not([type='hidden']):not([type='submit']):not([type='button']), select, textarea",
        ).length;
        state = {
          formId: getFormIdentifier(form),
          fieldsTouched: new Set(),
          fieldCount,
          startedAt: Date.now(),
          submitted: false,
          abandonedReported: false,
        };
        trackedForms.set(form, state);
      }
      return state;
    };

    const handleFormInteraction = (event: Event) => {
      if (!trackForms) return;
      const target = event.target as Element | null;
      if (!target) return;
      const form = target.closest("form");
      if (!(form instanceof HTMLFormElement)) return;
      const descriptor = getFieldDescriptor(target);
      if (!descriptor) return;
      const state = ensureFormState(form);
      state.fieldsTouched.add(descriptor);
    };

    const handleFormSubmit = (event: SubmitEvent) => {
      if (!trackForms && !trackSpecialAttributes) return;
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      const state = ensureFormState(form);
      state.submitted = true;
      if (trackForms) {
        enqueueEvent(getConfig(), {
          eventType: "form_submit",
          eventName: state.formId,
          formId: state.formId,
          durationMs: Math.max(0, Date.now() - state.startedAt),
          props: {
            formId: state.formId,
            fieldsTouchedCount: state.fieldsTouched.size,
            fieldCount: state.fieldCount,
          },
        });
      }
      if (trackSpecialAttributes && form.hasAttribute("data-pulse-event")) {
        const special = extractDeclarativeSpecialEvent(form);
        if (special) {
          emitCustomPayload(
            {
              eventType: "custom",
              eventName: special.eventName,
              formId: state.formId,
              durationMs: Math.max(0, Date.now() - state.startedAt),
              props: special.props,
            },
            {
              immediate: special.immediate,
              oncePerSession: special.oncePerSession,
            },
          );
        }
      }
    };

    if (trackForms) {
      document.addEventListener("focusin", handleFormInteraction, {
        capture: true,
      });
      document.addEventListener("change", handleFormInteraction, {
        capture: true,
      });
    }
    if (trackForms || trackSpecialAttributes) {
      document.addEventListener("submit", handleFormSubmit, {
        capture: true,
      });
    }

    // Client Error & Unhandled Rejection capture
    const emitError = (
      kind: "error" | "unhandledrejection",
      name: string,
      message: string,
      stack?: string,
      extra?: Record<string, unknown>,
    ) => {
      const dedupeKey = `${kind}:${message}`;
      if (reportedErrors.has(dedupeKey) || reportedErrors.size >= 50) return;
      reportedErrors.add(dedupeKey);

      enqueueEvent(getConfig(), {
        eventType: "error",
        eventName: name.slice(0, 120),
        errorMessage: message.slice(0, 500),
        errorStack: stack?.slice(0, 1500),
        props: {
          kind,
          ...extra,
        },
      });
    };

    const handleWindowError = (event: ErrorEvent) => {
      const errObj = event.error instanceof Error ? event.error : null;
      const message =
        errObj?.message || event.message || "Unknown script error";
      const name = errObj?.name || "Error";
      emitError("error", name, message, errObj?.stack, {
        source: event.filename?.slice(0, 300),
        lineno: event.lineno,
        colno: event.colno,
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const errObj = reason instanceof Error ? reason : null;
      const message =
        errObj?.message ||
        (typeof reason === "string"
          ? reason
          : "Unhandled promise rejection");
      const name = errObj?.name || "UnhandledRejection";
      emitError("unhandledrejection", name, message, errObj?.stack);
    };

    if (trackErrors) {
      window.addEventListener("error", handleWindowError);
      window.addEventListener("unhandledrejection", handleUnhandledRejection);
    }

    // Core Web Vitals (LCP, INP, CLS, TTFB)
    if (trackWebVitals && !vitalsRegistered) {
      vitalsRegistered = true;
      const reportVital = (metric: Metric) => {
        const cfg = activeConfig;
        if (!cfg) return;
        const decimals = metric.name === "CLS" ? 4 : 2;
        const vitalPath =
          metric.name === "LCP" || metric.name === "TTFB"
            ? initialPath
            : currentVitalPath;
        enqueueEvent(cfg, {
          eventType: "web_vital",
          eventName: metric.name,
          path: vitalPath,
          metricName: metric.name,
          metricValue: Number(metric.value.toFixed(decimals)),
          metricRating: metric.rating,
          props: {
            id: metric.id,
            delta: Number(metric.delta.toFixed(decimals)),
            navigationType: metric.navigationType,
          },
        } as EventPayload);
      };

      onLCP(reportVital);
      onINP(reportVital);
      onCLS(reportVital);
      onTTFB(reportVital);
    }

    return () => {
      cancelPendingTitleTimer();
      if (scrollThrottleTimer !== null) {
        window.clearTimeout(scrollThrottleTimer);
      }
      if (engagementInterval !== null) {
        window.clearInterval(engagementInterval);
      }
      for (const cleanup of deadClickCleanups) cleanup();
      deadClickCleanups.clear();

      if (trackEngagement) {
        window.removeEventListener("pointerdown", markInteraction);
        window.removeEventListener("keydown", markInteraction);
        window.removeEventListener("touchstart", markInteraction);
        window.removeEventListener("wheel", markInteraction);
        window.removeEventListener("mousemove", handleMouseMove);
      }
      if (trackScrollDepth || trackEngagement) {
        window.removeEventListener("scroll", handleScroll);
      }
      if (trackPageviews || trackEngagement || trackForms || trackScrollDepth) {
        window.history.pushState = origPushState;
        window.history.replaceState = origReplaceState;
        window.removeEventListener("popstate", handlePopState);
        window.removeEventListener("pagehide", handlePageHide);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
      }
      if (trackClicks || trackFriction || trackOutbound || trackSpecialAttributes) {
        document.removeEventListener("click", handleClick, { capture: true });
      }
      if (trackForms) {
        document.removeEventListener("focusin", handleFormInteraction, {
          capture: true,
        });
        document.removeEventListener("change", handleFormInteraction, {
          capture: true,
        });
      }
      if (trackForms || trackSpecialAttributes) {
        document.removeEventListener("submit", handleFormSubmit, {
          capture: true,
        });
      }
      if (trackErrors) {
        window.removeEventListener("error", handleWindowError);
        window.removeEventListener(
          "unhandledrejection",
          handleUnhandledRejection,
        );
      }
      activeConfig = null;
    };
  }, [
    disabled,
    trackPageviews,
    trackClicks,
    trackScrollDepth,
    trackEngagement,
    trackFriction,
    trackOutbound,
    trackForms,
    trackErrors,
    trackWebVitals,
    trackSpecialAttributes,
  ]);

  return null;
}
