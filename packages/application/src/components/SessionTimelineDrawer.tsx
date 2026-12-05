"use client";

import { X, Clock, MousePointer, Eye, AlertCircle, FormInput, ExternalLink, Download, Zap } from "lucide-react";
import { useEffect, useState } from "react";

interface TimelineEvent {
  id: string;
  eventType: string;
  eventName?: string;
  path: string;
  title?: string;
  createdAt: string;
  durationMs?: number;
  activeMs?: number;
  scrollDepth?: number;
  clickText?: string;
  clickSelector?: string;
  clickX?: number;
  clickY?: number;
  errorMessage?: string;
  errorStack?: string;
  formId?: string;
  metricName?: string;
  metricValue?: number;
  metricRating?: string;
  props?: Record<string, unknown>;
}

interface Props {
  visitorId: string | null;
  sessionId: string | null;
  appId: string;
  onClose: () => void;
}

function formatDuration(ms: number): string {
  if (!ms || ms <= 0) return "0s";
  const sec = Math.round(ms / 1000);
  if (sec < 60) return `${sec}s`;
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}m ${rem}s`;
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function EventIcon({ eventType }: { eventType: string }) {
  switch (eventType) {
    case "pageview":
      return <Eye className="h-4 w-4 text-blue-400" />;
    case "click":
    case "rage_click":
    case "dead_click":
      return <MousePointer className="h-4 w-4 text-purple-400" />;
    case "scroll":
      return <Zap className="h-4 w-4 text-yellow-400" />;
    case "form_submit":
    case "form_abandon":
      return <FormInput className="h-4 w-4 text-green-400" />;
    case "outbound":
      return <ExternalLink className="h-4 w-4 text-cyan-400" />;
    case "download":
      return <Download className="h-4 w-4 text-orange-400" />;
    case "error":
      return <AlertCircle className="h-4 w-4 text-red-400" />;
    case "web_vital":
      return <Clock className="h-4 w-4 text-indigo-400" />;
    default:
      return <Clock className="h-4 w-4 text-zinc-400" />;
  }
}

export function SessionTimelineDrawer({
  visitorId,
  sessionId,
  appId,
  onClose,
}: Props) {
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!visitorId && !sessionId) return;

    async function fetchTimeline() {
      setLoading(true);
      try {
        const params = new URLSearchParams({ appId });
        // Use the visitorId as identity, or fetch by sessionId if that's all we have
        if (visitorId) {
          params.append("identity", visitorId);
        } else if (sessionId) {
          // If only sessionId is provided, we need to fetch by session
          params.append("sessionId", sessionId);
        }

        const res = await fetch(`/api/analytics/journey?${params.toString()}`);
        if (res.ok) {
          const data = await res.json();
          // Extract events from sessions
          const allEvents: TimelineEvent[] = [];
          if (data.sessions && Array.isArray(data.sessions)) {
            for (const session of data.sessions) {
              if (sessionId && session.session_id !== sessionId) continue;
              
              if (session.events && Array.isArray(session.events)) {
                for (const ev of session.events) {
                  allEvents.push({
                    id: String(ev.id),
                    eventType: ev.event_type,
                    eventName: ev.event_name,
                    path: ev.path,
                    title: ev.title,
                    createdAt: ev.created_at,
                    durationMs: ev.duration_ms,
                    activeMs: ev.active_ms,
                    scrollDepth: ev.scroll_depth,
                    clickText: ev.click_text,
                    clickSelector: ev.click_selector,
                    clickX: ev.click_x,
                    clickY: ev.click_y,
                    errorMessage: ev.error_message,
                    errorStack: ev.error_stack,
                    formId: ev.form_id,
                    metricName: ev.metric_name,
                    metricValue: ev.metric_value,
                    metricRating: ev.metric_rating,
                    props: ev.props,
                  });
                }
              }
            }
          }
          setEvents(allEvents);
        }
      } catch (error) {
        console.error("Failed to fetch timeline:", error);
      } finally {
        setLoading(false);
      }
    }

    void fetchTimeline();
    
    // Auto-refresh every 5 seconds for live updates
    const interval = setInterval(() => {
      void fetchTimeline();
    }, 5000);
    
    return () => clearInterval(interval);
  }, [visitorId, sessionId, appId]);

  if (!visitorId && !sessionId) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <aside className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-2xl flex-col border-l border-zinc-800 bg-zinc-950 shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div>
            <h2 className="text-lg font-semibold text-white">
              User Journey Timeline
            </h2>
            <p className="mt-0.5 text-sm text-zinc-400">
              {sessionId
                ? `Session: ${sessionId.slice(0, 12)}...`
                : `Visitor: ${visitorId?.slice(0, 12)}...`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-zinc-400 transition hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Timeline Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
            </div>
          ) : events.length === 0 ? (
            <p className="py-12 text-center text-sm text-zinc-500">
              No events found for this session
            </p>
          ) : (
            <div className="relative space-y-4">
              {/* Vertical timeline line */}
              <div className="absolute left-[13px] top-0 bottom-0 w-px bg-zinc-800" />

              {events.map((event) => (
                <div key={event.id} className="relative flex gap-4">
                  {/* Icon */}
                  <div className="relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 border-zinc-800 bg-zinc-950">
                    <EventIcon eventType={event.eventType} />
                  </div>

                  {/* Event Card */}
                  <div className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900/60 p-4">
                    <div className="mb-2 flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-zinc-200">
                            {event.eventType === "pageview"
                              ? "Page View"
                              : event.eventType === "rage_click"
                              ? "Rage Click"
                              : event.eventType === "dead_click"
                              ? "Dead Click"
                              : event.eventType === "form_submit"
                              ? "Form Submit"
                              : event.eventType === "form_abandon"
                              ? "Form Abandoned"
                              : event.eventType === "web_vital"
                              ? event.metricName?.toUpperCase()
                              : event.eventName || event.eventType}
                          </span>
                          {event.eventType === "rage_click" && (
                            <span className="rounded-full bg-red-500/15 px-2 py-0.5 text-xs font-medium text-red-400">
                              Friction
                            </span>
                          )}
                          {event.eventType === "dead_click" && (
                            <span className="rounded-full bg-yellow-500/15 px-2 py-0.5 text-xs font-medium text-yellow-400">
                              UX Issue
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-zinc-500">
                          {formatTime(event.createdAt)}
                        </p>
                      </div>
                    </div>

                    {/* Event Details */}
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2 text-zinc-400">
                        <code className="rounded bg-zinc-800 px-1.5 py-0.5 text-xs font-mono text-indigo-300">
                          {event.path}
                        </code>
                        {event.title && (
                          <span className="text-xs text-zinc-500">
                            • {event.title}
                          </span>
                        )}
                      </div>

                      {event.durationMs != null && event.durationMs > 0 && (
                        <div className="flex items-center gap-4 text-xs">
                          <span className="text-zinc-500">
                            Duration:{" "}
                            <span className="font-medium text-zinc-300">
                              {formatDuration(event.durationMs)}
                            </span>
                          </span>
                          {event.activeMs != null && (
                            <span className="text-zinc-500">
                              Active:{" "}
                              <span className="font-medium text-green-400">
                                {formatDuration(event.activeMs)}
                              </span>
                            </span>
                          )}
                        </div>
                      )}

                      {event.scrollDepth != null && event.scrollDepth > 0 && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-zinc-500">
                            Scroll depth:
                          </span>
                          <div className="flex-1">
                            <div className="h-1.5 rounded-full bg-zinc-800">
                              <div
                                className="h-1.5 rounded-full bg-indigo-500"
                                style={{ width: `${event.scrollDepth}%` }}
                              />
                            </div>
                          </div>
                          <span className="text-xs font-medium text-zinc-300">
                            {event.scrollDepth}%
                          </span>
                        </div>
                      )}

                      {event.clickText && (
                        <div className="text-xs">
                          <span className="text-zinc-500">Clicked: </span>
                          <span className="font-medium text-zinc-200">
                            &quot;{event.clickText}&quot;
                          </span>
                        </div>
                      )}

                      {event.clickSelector && (
                        <div className="text-xs">
                          <span className="text-zinc-500">Selector: </span>
                          <code className="font-mono text-xs text-purple-300">
                            {event.clickSelector}
                          </code>
                        </div>
                      )}

                      {event.clickX != null && event.clickY != null && (
                        <div className="text-xs text-zinc-500">
                          Position: ({event.clickX}, {event.clickY})
                        </div>
                      )}

                      {event.errorMessage && (
                        <div className="mt-2 rounded-lg bg-red-500/10 p-3">
                          <p className="text-xs font-medium text-red-400">
                            {event.errorMessage}
                          </p>
                          {event.errorStack && (
                            <details className="mt-2">
                              <summary className="cursor-pointer text-xs text-red-400/70">
                                Stack trace
                              </summary>
                              <pre className="mt-2 max-h-32 overflow-auto text-xs text-red-300/60">
                                {event.errorStack}
                              </pre>
                            </details>
                          )}
                        </div>
                      )}

                      {event.formId && (
                        <div className="text-xs text-zinc-500">
                          Form: <code className="text-green-300">{event.formId}</code>
                        </div>
                      )}

                      {event.metricName && event.metricValue != null && (
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-zinc-500">
                            {event.metricName}:
                          </span>
                          <span
                            className={`text-xs font-semibold ${
                              event.metricRating === "good"
                                ? "text-green-400"
                                : event.metricRating === "needs-improvement"
                                ? "text-yellow-400"
                                : "text-red-400"
                            }`}
                          >
                            {event.metricValue.toFixed(2)}
                            {event.metricName === "CLS" ? "" : "ms"}
                          </span>
                          {event.metricRating && (
                            <span
                              className={`rounded-full px-2 py-0.5 text-xs ${
                                event.metricRating === "good"
                                  ? "bg-green-500/15 text-green-400"
                                  : event.metricRating === "needs-improvement"
                                  ? "bg-yellow-500/15 text-yellow-400"
                                  : "bg-red-500/15 text-red-400"
                              }`}
                            >
                              {event.metricRating}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
