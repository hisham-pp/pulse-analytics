"use client";

import { useState, useEffect, useCallback } from "react";
import type { DashboardSummary } from "@/lib/types";
import { useDashboardContext } from "@/hooks/useDashboardContext";
import { BehaviorTab } from "@/components/BehaviorTab";

export default function BehaviorPage() {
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

  if (!summary) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <p className="text-sm text-zinc-500">
          {loading ? "Loading behavior data..." : "No data available"}
        </p>
      </div>
    );
  }

  return (
    <BehaviorTab
      metrics={{
        bounceRate: summary.bounceRate,
        avgSessionDepth: summary.avgSessionDepth,
        newVisitors: summary.newVisitors,
        returningVisitors: summary.returningVisitors,
        activitySeries: summary.activitySeries || [],
        entryPages: summary.entryPages || [],
        exitPages: summary.exitPages || [],
        pathTransitions: summary.pathTransitions || [],
      }}
    />
  );
}
