import { parseQueryParams } from "./dom";
import type { EventPayload, InternalConfig } from "./types";

interface FetchLaterInitLike extends RequestInit {
  activateAfter?: number;
}

interface FetchLaterResultLike {
  readonly activated: boolean;
}

type FetchLaterFn = (
  input: RequestInfo | URL,
  init?: FetchLaterInitLike,
) => FetchLaterResultLike;

const MAX_QUEUE_SIZE = 25;
const MAX_BATCH_BYTES = 6000;

let queue: Record<string, unknown>[] = [];
let queuedEndpoint = "";
let queuedAppId = "";
let fetchLaterResult: FetchLaterResultLike | null = null;
let fetchLaterController: AbortController | null = null;

function randomId(prefix: string): string {
  if (
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
  ) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Math.random().toString(36).slice(2)}${Date.now().toString(36)}`;
}

export function getVisitorId(): string {
  try {
    const key = "__pulse_vid";
    let vid = window.localStorage.getItem(key);
    if (!vid) {
      vid = randomId("v");
      window.localStorage.setItem(key, vid);
    }
    return vid;
  } catch {
    return randomId("v");
  }
}

export function getSessionId(): string {
  try {
    const key = "__pulse_sid";
    const tsKey = "__pulse_sts";
    const now = Date.now();
    const last = Number(window.sessionStorage.getItem(tsKey) || "0");
    let sid = window.sessionStorage.getItem(key);

    if (!sid || now - last > 30 * 60 * 1000) {
      sid = randomId("s");
      window.sessionStorage.setItem(key, sid);
    }
    window.sessionStorage.setItem(tsKey, String(now));
    return sid;
  } catch {
    return randomId("s");
  }
}

function ensureFetchLater(): FetchLaterFn {
  const g = globalThis as unknown as { fetchLater?: FetchLaterFn };
  if (typeof g.fetchLater === "function") {
    return g.fetchLater.bind(globalThis);
  }

  const polyfill: FetchLaterFn = (url, init = {}) => {
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    let activated = false;

    function sendNow() {
      if (!(init.signal && init.signal.aborted)) {
        if (
          "keepalive" in Request.prototype ||
          init.method !== "POST" ||
          init.headers
        ) {
          void fetch(url, Object.assign({}, init, { keepalive: true })).catch(
            () => {
              // Never throw from telemetry
            },
          );
          activated = true;
        } else if (typeof navigator.sendBeacon === "function") {
          activated = navigator.sendBeacon(
            typeof url === "string" ? url : url.toString(),
            init.body as BodyInit,
          );
        }
      }
      destroy();
    }

    function destroy() {
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", sendNow);
      }
      if (timeoutHandle !== undefined) {
        clearTimeout(timeoutHandle);
      }
    }

    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      queueMicrotask(sendNow);
    } else {
      if (typeof document !== "undefined") {
        document.addEventListener("visibilitychange", sendNow);
      }
      if (typeof init.activateAfter === "number" && init.activateAfter >= 0) {
        timeoutHandle = setTimeout(sendNow, init.activateAfter);
      }
    }

    if (init.signal) {
      init.signal.addEventListener("abort", destroy);
    }

    return {
      get activated() {
        return activated;
      },
    };
  };

  g.fetchLater = polyfill;
  return polyfill;
}

export function buildEventRecord(
  config: InternalConfig,
  payload: EventPayload,
): Record<string, unknown> {
  const url = new URL(window.location.href);
  const queryStr = url.search || undefined;
  const queryParams = url.search
    ? parseQueryParams(url.searchParams)
    : undefined;

  return {
    appId: config.appId,
    visitorId: getVisitorId(),
    sessionId: getSessionId(),
    userId: config.userId ?? undefined,
    userEmail: config.userEmail ?? undefined,
    userTraits: config.userTraits ?? undefined,
    path: payload.path ?? url.pathname,
    query: payload.query ?? queryStr,
    queryParams: payload.queryParams ?? queryParams,
    url: payload.url ?? url.href,
    title: payload.title ?? document.title,
    referrer: document.referrer || undefined,
    screenWidth: window.screen?.width,
    screenHeight: window.screen?.height,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    language: navigator.language,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    utmSource: url.searchParams.get("utm_source") ?? undefined,
    utmMedium: url.searchParams.get("utm_medium") ?? undefined,
    utmCampaign: url.searchParams.get("utm_campaign") ?? undefined,
    ...payload,
  };
}

function resetQueueState() {
  fetchLaterController = null;
  fetchLaterResult = null;
  queue = [];
}

function sendFallbackDirect(endpoint: string, body: string) {
  try {
    void fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {
      // Never throw from telemetry
    });
  } catch {
    if (typeof navigator !== "undefined" && typeof navigator.sendBeacon === "function") {
      navigator.sendBeacon(endpoint, new Blob([body], { type: "text/plain" }));
    }
  }
}

function scheduleBatch(
  endpoint: string,
  appId: string,
  activateAfterMs: number,
) {
  if (queue.length === 0) return;

  const body = JSON.stringify({
    appId,
    events: queue,
  });

  if (fetchLaterController) {
    fetchLaterController.abort();
  }
  fetchLaterController = new AbortController();

  try {
    const fetchLater = ensureFetchLater();
    fetchLaterResult = fetchLater(endpoint, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      signal: fetchLaterController.signal,
      activateAfter: activateAfterMs,
    });
  } catch {
    // Quota or cross-origin deferred-fetch restriction fallback
    resetQueueState();
    sendFallbackDirect(endpoint, body);
  }
}

export function enqueueEvent(
  config: InternalConfig,
  payload: EventPayload,
  immediate = false,
) {
  if (typeof window === "undefined") return;

  if (
    fetchLaterResult?.activated ||
    queue.length >= MAX_QUEUE_SIZE ||
    (queuedEndpoint && queuedEndpoint !== config.endpoint) ||
    (queuedAppId && queuedAppId !== config.appId)
  ) {
    resetQueueState();
  }

  queuedEndpoint = config.endpoint;
  queuedAppId = config.appId;

  const record = buildEventRecord(config, payload);
  const candidate = [...queue, record];
  const candidateBytes = JSON.stringify({
    appId: config.appId,
    events: candidate,
  }).length;

  if (candidateBytes > MAX_BATCH_BYTES && queue.length > 0) {
    const previousBody = JSON.stringify({
      appId: config.appId,
      events: queue,
    });
    if (fetchLaterController) {
      fetchLaterController.abort();
    }
    resetQueueState();
    sendFallbackDirect(config.endpoint, previousBody);
  }

  queue.push(record);
  scheduleBatch(
    config.endpoint,
    config.appId,
    immediate ? 0 : config.batchWindowMs,
  );
}

export function flushTelemetryQueue() {
  if (typeof window === "undefined") return;
  if (fetchLaterResult?.activated || queue.length === 0 || !queuedEndpoint) {
    return;
  }

  const body = JSON.stringify({
    appId: queuedAppId,
    events: queue,
  });

  if (fetchLaterController) {
    fetchLaterController.abort();
  }
  resetQueueState();
  sendFallbackDirect(queuedEndpoint, body);
}
