"use client";

import { useState, useEffect, useCallback } from "react";
import type { DashboardSummary } from "@/lib/types";
import { useDashboardContext } from "@/hooks/useDashboardContext";

export default function ClicksPage() {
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
    }, 10000);

    return () => clearInterval(interval);
  }, [fetchData]);

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h2 className="mb-4 text-sm font-semibold text-zinc-200">
        Everywhere Users Clicked
      </h2>
      <div
        tabIndex={0}
        role="region"
        aria-label="Click tracking table"
        className="table-wrapper overflow-x-auto"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="py-2.5 pr-4 font-medium">Element</th>
              <th className="py-2.5 pr-4 font-medium">Text / Label</th>
              <th className="py-2.5 pr-4 font-medium">Page Path</th>
              <th className="py-2.5 pr-4 font-medium">Selector</th>
              <th className="py-2.5 pr-4 text-right font-medium">Clicks</th>
              <th className="py-2.5 text-right font-medium">Visitors</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {loading && !summary ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : (summary?.topClicks ?? []).length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-zinc-500">
                  No click events recorded yet.
                </td>
              </tr>
            ) : (
              summary?.topClicks.map((click, idx) => (
                <tr key={`${click.path}-${click.selector}-${idx}`}>
                  <td className="py-2.5 pr-4">
                    <span className="rounded bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-indigo-300">
                      &lt;{click.tag}&gt;
                    </span>
                  </td>
                  <td className="max-w-xs truncate py-2.5 pr-4 font-medium text-zinc-200">
                    {click.text}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-zinc-400">
                    {click.path}
                  </td>
                  <td className="max-w-xs truncate py-2.5 pr-4 font-mono text-zinc-500">
                    {click.selector}
                  </td>
                  <td className="py-2.5 pr-4 text-right font-semibold tabular-nums text-white">
                    {click.count}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-zinc-400">
                    {click.uniqueVisitors}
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
