"use client";

import { PROJECT_ROLE_META } from "@/lib/project-roles";
import type { ProjectRole } from "@/lib/types";
import {
  CoreChip,
  CoreIcon,
  CorePaper,
  CoreSectionCard,
  CoreStack,
  CoreText,
} from "@/components/core";

export function RoleBadge({ role }: { role: ProjectRole }) {
  const meta = PROJECT_ROLE_META[role];
  const iconName =
    role === "owner" ? "crown" : role === "admin" ? "shield" : undefined;

  return (
    <CoreChip
      variant="outlined"
      color={meta.chipColor}
      icon={iconName ? <CoreIcon name={iconName} size="inherit" /> : undefined}
      label={meta.label}
    />
  );
}

export function RolePermissionsList({
  currentRole,
}: {
  currentRole?: ProjectRole;
}) {
  return (
    <CoreStack spacing={1.5}>
      {(["owner", "admin", "editor", "viewer"] as const).map((roleKey) => {
        const meta = PROJECT_ROLE_META[roleKey];
        const isCurrent = currentRole === roleKey;
        return (
          <CorePaper
            key={roleKey}
            variant="outlined"
            sx={{
              p: 1.75,
              bgcolor: "background.default",
              borderColor: isCurrent ? "primary.main" : "divider",
            }}
          >
            <CoreStack
              direction="row"
              spacing={1}
              alignItems="center"
              justifyContent="space-between"
              sx={{ flexWrap: "wrap" }}
            >
              <CoreStack direction="row" spacing={1} alignItems="center">
                <RoleBadge role={roleKey} />
                {isCurrent ? (
                  <CoreChip size="small" variant="outlined" label="Your role" />
                ) : null}
              </CoreStack>
              <CoreText variant="caption" tone="secondary">
                {meta.shortDescription}
              </CoreText>
            </CoreStack>
            <CoreStack
              direction="row"
              spacing={0.75}
              useFlexGap
              sx={{ mt: 1.25, flexWrap: "wrap" }}
            >
              {meta.capabilities.map((cap) => (
                <CoreChip key={cap} variant="outlined" label={cap} />
              ))}
            </CoreStack>
          </CorePaper>
        );
      })}
    </CoreStack>
  );
}

export function RolePermissionsCard({
  currentRole,
}: {
  currentRole?: ProjectRole;
}) {
  return (
    <CoreSectionCard
      title="Role Permissions"
      subtitle="Database-enforced access levels across analytics, special events, and team settings."
    >
      <RolePermissionsList currentRole={currentRole} />
    </CoreSectionCard>
  );
}
