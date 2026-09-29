/**
 * What this file does:
 * Centralizes the role-to-action matrix so authorization rules stay reviewable and testable.
 * What calls it:
 * Request-context guards and services performing state-changing operations.
 * What it calls:
 * Shared role types from `src/types/domain.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Hiding permission checks inside UI branches instead of enforcing them at the server boundary.
 */

import { AuthorizationError } from "@/lib/http/api-errors";
import type { RequestContext, Role } from "@/types/domain";

export type PermissionAction =
  | "opportunity:manage"
  | "application:review"
  | "application:create"
  | "award:manage"
  | "report:submit"
  | "report:approve"
  | "job:run";

const permissionMatrix: Record<PermissionAction, Role[]> = {
  "opportunity:manage": ["PLATFORM_ADMIN", "GRANTOR_ADMIN"],
  "application:review": ["PLATFORM_ADMIN", "GRANTOR_ADMIN", "GRANTOR_REVIEWER"],
  "application:create": ["PLATFORM_ADMIN", "GRANTEE_ADMIN", "GRANTEE_MANAGER"],
  "award:manage": ["PLATFORM_ADMIN", "GRANTOR_ADMIN"],
  "report:submit": ["PLATFORM_ADMIN", "GRANTEE_ADMIN", "GRANTEE_MANAGER"],
  "report:approve": ["PLATFORM_ADMIN", "GRANTOR_ADMIN", "GRANTOR_REVIEWER"],
  "job:run": ["PLATFORM_ADMIN", "GRANTOR_ADMIN"],
};

export function canPerform(role: Role, action: PermissionAction): boolean {
  return permissionMatrix[action].includes(role);
}

export function assertCan(context: RequestContext, action: PermissionAction): void {
  // ⚠️ SENIOR NOTE: Centralizing RBAC in one matrix makes permission drift visible during reviews; ad hoc role checks do not scale.
  if (!canPerform(context.user.role, action)) {
    throw new AuthorizationError(`Role ${context.user.role} cannot perform ${action}`);
  }
}

export function isGrantorRole(role: Role): boolean {
  return role === "PLATFORM_ADMIN" || role.startsWith("GRANTOR_");
}

export function isGranteeRole(role: Role): boolean {
  return role === "PLATFORM_ADMIN" || role.startsWith("GRANTEE_");
}
