"use client";

import { useState } from "react";
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { ClickHeatmap } from "@/components/ClickHeatmap";

export default function HeatmapPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(10000);
  const [selectedPathOverride, setSelectedPathOverride] = useState<string | null>(null);
  const [selectedDevice, setSelectedDevice] = useState("");

  if (!summary) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <p className="text-sm text-zinc-500">
          {loading ? "Loading heatmap data..." : "No data available"}
        </p>
      </div>
    );
  }

  const paths = summary.facets?.paths?.length ? summary.facets.paths : ["/"];
  const selectedPath =
    selectedPathOverride && paths.includes(selectedPathOverride)
      ? selectedPathOverride
      : paths[0];

  return (
    <ClickHeatmap
      points={summary.heatmapPoints || []}
      paths={paths}
      devices={summary.facets?.devices || []}
      selectedPath={selectedPath}
      selectedDevice={selectedDevice}
      onPathChange={setSelectedPathOverride}
      onDeviceChange={setSelectedDevice}
    />
  );
}
