"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { DashboardSummary } from "@/lib/types";
import { useDashboardContext } from "@/hooks/useDashboardContext";

export default function UsersPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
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

  const openUserDrawer = (identity: string) => {
    const params = new URLSearchParams(searchParams);
    params.set("visitor", identity);
    router.push(`/users?${params.toString()}`, { scroll: false });
  };

  return (
    <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <h2 className="mb-4 text-sm font-semibold text-zinc-200">
        Visitors & Identified Users
      </h2>
      <div
        tabIndex={0}
        role="region"
        aria-label="Visitors and users table"
        className="table-wrapper overflow-x-auto"
      >
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 text-zinc-400">
              <th className="py-2.5 pr-4 font-medium">User / Visitor ID</th>
              <th className="py-2.5 pr-4 font-medium">Country</th>
              <th className="py-2.5 pr-4 font-medium">Browser / OS</th>
              <th className="py-2.5 pr-4 font-medium">Device</th>
              <th className="py-2.5 pr-4 text-right font-medium">Views</th>
              <th className="py-2.5 pr-4 text-right font-medium">Clicks</th>
              <th className="py-2.5 pr-4 text-right font-medium">Sessions</th>
              <th className="py-2.5 text-right font-medium">Last Seen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {loading && !summary ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-zinc-500">
                  Loading...
                </td>
              </tr>
            ) : (summary?.users ?? []).length === 0 ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-zinc-500">
                  No visitors recorded yet.
                </td>
              </tr>
            ) : (
              summary?.users.map((u) => (
                <tr
                  key={u.identity}
                  onClick={() => openUserDrawer(u.identity)}
                  className="cursor-pointer hover:bg-zinc-800/50 transition"
                >
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2 w-2 rounded-full ${
                          u.isIdentified ? "bg-emerald-400" : "bg-zinc-600"
                        }`}
                      />
                      <span className="font-mono text-zinc-200">
                        {u.userEmail || u.identity}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-300">
                    {u.country || "Unknown"}
                  </td>
                  <td className="py-2.5 pr-4 text-zinc-300">
                    {u.browser || "Unknown"} / {u.os || "Unknown"}
                  </td>
                  <td className="py-2.5 pr-4 capitalize text-zinc-400">
                    {u.deviceType || "desktop"}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-white">
                    {u.pageviews}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-300">
                    {u.clicks}
                  </td>
                  <td className="py-2.5 pr-4 text-right tabular-nums text-zinc-400">
                    {u.sessions}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-zinc-400">
                    {new Date(u.lastSeen).toLocaleString()}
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
