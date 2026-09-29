/**
 * What this file does:
 * Owns user and organization lookups used by auth and request-context creation.
 * What calls it:
 * `src/services/authService.ts` and `src/lib/auth/request-context.ts`.
 * What it calls:
 * `src/lib/db/store.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Returning partial user objects from auth lookups and forcing downstream code to make extra unsafe assumptions.
 */

import { NotFoundError } from "@/lib/http/api-errors";
import { readStore } from "@/lib/db/store";
import type { OrganizationRecord, UserRecord } from "@/types/domain";

export function findUserByEmail(email: string): UserRecord | null {
  return readStore().users.find((user) => user.email === email) ?? null;
}

export function findUserById(userId: string): UserRecord | null {
  return readStore().users.find((user) => user.id === userId) ?? null;
}

export function findOrganizationById(organizationId: string): OrganizationRecord | null {
  return (
    readStore().organizations.find((organization) => organization.id === organizationId) ??
    null
  );
}

export function requireOrganizationById(organizationId: string): OrganizationRecord {
  const organization = findOrganizationById(organizationId);
  if (!organization) {
    throw new NotFoundError("Organization not found");
  }

  return organization;
}
