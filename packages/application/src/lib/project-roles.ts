import type { InvitableProjectRole, ProjectRole } from "@/lib/types";

export interface ProjectRoleMeta {
  value: ProjectRole;
  label: string;
  shortDescription: string;
  capabilities: string[];
  chipColor: "warning" | "primary" | "info" | "default";
}

export const PROJECT_ROLE_META: Record<ProjectRole, ProjectRoleMeta> = {
  owner: {
    value: "owner",
    label: "Owner",
    shortDescription: "Full project control including deletion and all member management.",
    capabilities: [
      "View & export all analytics",
      "Manage special events & project settings",
      "Add, update roles, and remove members",
      "Delete project",
    ],
    chipColor: "warning",
  },
  admin: {
    value: "admin",
    label: "Admin",
    shortDescription: "Manage team access, special events, and project settings.",
    capabilities: [
      "View & export all analytics",
      "Manage special events & project settings",
      "Add, update roles, and remove members",
    ],
    chipColor: "primary",
  },
  editor: {
    value: "editor",
    label: "Editor",
    shortDescription: "Configure special events and update project settings.",
    capabilities: [
      "View & export all analytics",
      "Manage special events & project settings",
    ],
    chipColor: "info",
  },
  viewer: {
    value: "viewer",
    label: "Viewer",
    shortDescription: "Read-only access to dashboards, funnels, and exports.",
    capabilities: ["View & export all analytics"],
    chipColor: "default",
  },
};

export const INVITABLE_ROLE_OPTIONS: ReadonlyArray<{
  value: InvitableProjectRole;
  label: string;
  description: string;
}> = [
  {
    value: "viewer",
    label: "Viewer",
    description: "Read-only access to analytics, reports, and exports.",
  },
  {
    value: "editor",
    label: "Editor",
    description: "View analytics plus configure special events and settings.",
  },
  {
    value: "admin",
    label: "Admin",
    description: "Full access to team management, special events, and settings.",
  },
];

export function isProjectRole(value: unknown): value is ProjectRole {
  return (
    value === "owner" ||
    value === "admin" ||
    value === "editor" ||
    value === "viewer"
  );
}

export function isInvitableProjectRole(
  value: unknown,
): value is InvitableProjectRole {
  return value === "admin" || value === "editor" || value === "viewer";
}

export function canManageProjectMembers(
  role: ProjectRole | null | undefined,
): boolean {
  return role === "owner" || role === "admin";
}

export function canEditProject(role: ProjectRole | null | undefined): boolean {
  return role === "owner" || role === "admin" || role === "editor";
}

export function canDeleteProject(
  role: ProjectRole | null | undefined,
): boolean {
  return role === "owner";
}
