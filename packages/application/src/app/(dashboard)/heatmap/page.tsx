"use client";

import { useState } from "react";
import CardContent from "@mui/material/CardContent";
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { ClickHeatmap } from "@/components/ClickHeatmap";
import { CoreCard } from "@/components/core/CoreCard";
import { CoreEmptyState, CoreSpinner } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";

export default function HeatmapPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(15000);
  const [selectedPathOverride, setSelectedPathOverride] = useState<string | null>(null);
  const [selectedDevice, setSelectedDevice] = useState("");

  if (!summary) {
    return (
      <CoreCard>
        <CardContent>
          <CoreEmptyState
            icon={
              loading ? (
                <CoreSpinner size={28} />
              ) : (
                <CoreIcon name="heatmap" size={32} />
              )
            }
            title={loading ? "Loading heatmap data..." : "No heatmap data available"}
            description={
              loading
                ? "Aggregating spatial click coordinates across viewports."
                : "Select an application with recorded click events to view coordinate heatmaps."
            }
          />
        </CardContent>
      </CoreCard>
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
