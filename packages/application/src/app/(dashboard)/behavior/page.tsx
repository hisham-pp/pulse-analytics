"use client";

import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { BehaviorTab } from "@/components/BehaviorTab";

export default function BehaviorPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(10000);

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
