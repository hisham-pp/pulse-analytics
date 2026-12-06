"use client";

import CardContent from "@mui/material/CardContent";
import { useDashboardSummary } from "@/hooks/useDashboardContext";
import { FunnelBuilder } from "@/components/FunnelBuilder";
import { CoreCard } from "@/components/core/CoreCard";
import { CoreEmptyState } from "@/components/core/CoreFeedback";
import { CoreIcon } from "@/components/core/CoreIcon";

export default function FunnelPage() {
  const { selectedAppId, range, data: summary } = useDashboardSummary(15000);

  if (!selectedAppId) {
    return (
      <CoreCard>
        <CardContent>
          <CoreEmptyState
            icon={<CoreIcon name="funnel" size={32} />}
            title="No application selected"
            description="Select or create an application to build multi-step conversion funnels."
          />
        </CardContent>
      </CoreCard>
    );
  }

  return (
    <FunnelBuilder
      appId={selectedAppId}
      range={range}
      topPages={summary?.topPages ?? []}
    />
  );
}
