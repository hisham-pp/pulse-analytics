"use client";

import { useDashboardContext } from "@/hooks/useDashboardContext";
import { FunnelBuilder } from "@/components/FunnelBuilder";

export default function FunnelPage() {
  const { selectedAppId, range } = useDashboardContext();

  if (!selectedAppId) {
    return (
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center">
        <p className="text-sm text-zinc-500">
          Please select an application to build funnels
        </p>
      </div>
    );
  }

  return <FunnelBuilder appId={selectedAppId} range={range} />;
}
