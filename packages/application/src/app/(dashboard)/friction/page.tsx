"use client";

import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { FrictionTable } from "@/components/FrictionTable";

export default function FrictionPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(10000);

  if (!summary) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <p className="text-sm text-zinc-500">
          {loading ? "Loading friction data..." : "No data available"}
        </p>
      </div>
    );
  }

  return (
    <FrictionTable
      items={summary.frictionItems || []}
      onViewDetails={(item) => {
        console.log("View friction details:", item);
      }}
    />
  );
}
