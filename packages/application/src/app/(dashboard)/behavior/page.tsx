"use client";

import CardContent from "@mui/material/CardContent";
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { BehaviorTab } from "@/components/BehaviorTab";
import { CoreCard } from "@/components/core/CoreCard";
import { CoreEmptyState, CoreSpinner } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";

export default function BehaviorPage() {
  const { data: summary, isLoading: loading } = useDashboardSummary(15000);

  if (!summary) {
    return (
      <CoreCard>
        <CardContent>
          <CoreEmptyState
            icon={
              loading ? (
                <CoreSpinner size={28} />
              ) : (
                <CoreIcon name="behavior" size={32} />
              )
            }
            title={
              loading
                ? "Loading behavior & flow analytics..."
                : "No behavior data available"
            }
            description={
              loading
                ? "Fetching session journeys, retention cohorts, and scroll telemetry."
                : "Select an application or adjust your time range to inspect user behavior."
            }
          />
        </CardContent>
      </CoreCard>
    );
  }

  return (
    <BehaviorTab
      metrics={{
        bounceRate: summary.bounceRate,
        avgSessionDepth: summary.avgSessionDepth,
        newVisitors: summary.newVisitors,
        returningVisitors: summary.returningVisitors,
        avgActiveMs: summary.avgActiveMs,
        avgDurationMs: summary.avgDurationMs,
        activitySeries: summary.activitySeries || [],
        cohorts: summary.cohorts || [],
        scrollByPage: summary.scrollByPage || [],
        utmAttribution: summary.utmAttribution || [],
        entryPages: summary.entryPages || [],
        exitPages: summary.exitPages || [],
        pathTransitions: summary.pathTransitions || [],
      }}
    />
  );
}
