"use client";

import { useState, useEffect, useCallback } from "react";
import type { DashboardSummary } from "@/lib/types";
import { useDashboardContext } from "@/hooks/useDashboardContext";

export default function EventsPage() {
  const { selectedAppId, range, filters } = useDashboardContext();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!selectedAppId) {
      setSummary(null);
      return;
    }
    setLoading(true);
    try {
      const params = new URLSearchParams({
        appId: selectedAppId,
        range,
        ...Object.fromEntries(
          Object.entries(filters).filter(([, v]) => v !== null) as [string, string][]
        ),
      });
      const res = await fetch(`/api/analytics?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as DashboardSummary;
        setSummary(data);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedAppId, range, filters]);

  useEffect(() => {
    void fetchData();

    const interval = setInterval(() => {
      void fetchData();
    }, 5000); // Faster refresh for live events

    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-zinc-200">
          Recent Events (Latest 50)
        </h2>
        {loading && (
          <div className="flex items-center gap-1.5 text-xs text-zinc-500">
            <div className="h-1.5 w-1.5 rounded-full bg-green-500 animate-pulse" />
            <span>Live</span>
          </div>
        )}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Recent events table"
        className="table-wrapper overflow-x-auto"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="py-2.5 pr-4 font-medium">Time</th>
              <th className="py-2.5 pr-4 font-medium">Type</th>
              <th className="py-2.5 pr-4 font-medium">Path</th>
              <th className="py-2.5 pr-4 font-medium">Detail</th>
              <th className="py-2.5 pr-4 font-medium">Country</th>
              <th className="py-2.5 pr-4 font-medium">Browser</th>
              <th className="py-2.5 font-medium">Visitor / User</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {loading && !summary ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : (summary?.recentEvents ?? []).length === 0 ? (
              <tr>
                <td colSpan={7} className="py-8 text-center text-zinc-500">
                  No events recorded yet.
                </td>
              </tr>
            ) : (
              summary?.recentEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="whitespace-nowrap py-2.5 pr-4 tabular-nums text-zinc-400">
                    {new Date(ev.created_at).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 pr-4">
                    <span
                      className={`rounded px-1.5 py-0.5 font-medium ${
                        ev.event_type === "click"
                          ? "bg-emerald-500/15 text-emerald-300"
                          : ev.event_type === "pageview"
                            ? "bg-indigo-500/15 text-indigo-300"
                            : "bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {ev.event_type}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-zinc-200">
                    {ev.path}
                  </td>
                  <td className="max-w-xs truncate py-2.5 pr-4 text-zinc-400">
                    {ev.event_type === "click"
                      ? `${ev.click_tag ?? ""} "${ev.click_text ?? ""}"`
                      : ev.event_name || ev.title || "-"}
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-300">
                    {ev.country || "Unknown"}
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-300">
                    {ev.browser || "Unknown"}
                  </td>
                  <td className="max-w-[140px] truncate py-2.5 font-mono text-zinc-400">
                    {ev.user_email || ev.user_id || ev.visitor_id}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
