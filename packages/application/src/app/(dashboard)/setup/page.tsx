"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  buildScopedSearchParams,
  useDashboardContext,
} from "@/hooks/useDashboardContext";
import { CoreSectionCard } from "@/components/core/CoreCard";
import { CoreEmptyState, CoreSpinner } from "@/components/core/CoreFeedback";

export default function SetupRedirectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedAppId } = useDashboardContext();

  useEffect(() => {
    const params = buildScopedSearchParams(searchParams, selectedAppId);
    params.set("tab", "sdk");
    router.replace(`/settings?${params.toString()}`);
  }, [router, searchParams, selectedAppId]);

  return (
    <CoreSectionCard>
      <CoreEmptyState
        icon={<CoreSpinner size={28} />}
        title="Redirecting to Settings..."
        description="SDK installation instructions have moved to the Settings page."
      />
    </CoreSectionCard>
  );
}
