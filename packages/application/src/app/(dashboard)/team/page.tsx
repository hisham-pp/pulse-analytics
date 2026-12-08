"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  buildScopedSearchParams,
  useDashboardContext,
} from "@/hooks/useDashboardContext";
import {
  CoreEmptyState,
  CoreSectionCard,
  CoreSpinner,
} from "@/components/core";

export default function TeamRedirectPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { selectedAppId } = useDashboardContext();

  useEffect(() => {
    const params = buildScopedSearchParams(searchParams, selectedAppId);
    params.set("tab", "team");
    router.replace(`/settings?${params.toString()}`);
  }, [router, searchParams, selectedAppId]);

  return (
    <CoreSectionCard>
      <CoreEmptyState
        icon={<CoreSpinner size={28} />}
        title="Redirecting to Settings..."
        description="Team & Access management has moved to the Settings page."
      />
    </CoreSectionCard>
  );
}
