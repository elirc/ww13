import { getSessionCookieName, createSessionCookieValue } from "@/lib/auth/session";
import { resetStore } from "@/lib/db/store";
import { findOrganizationById, findUserById } from "@/repositories/userRepository";
import type { RequestContext } from "@/types/domain";

export function resetDemoStore() {
  resetStore();
}

export function buildCookieHeader(userId: string): string {
  return `${getSessionCookieName()}=${createSessionCookieValue(userId)}`;
}

export function createRequestContext(userId: string): RequestContext {
  const user = findUserById(userId);
  if (!user) {
    throw new Error(`Missing test user ${userId}`);
  }

  const organization = findOrganizationById(user.organizationId);
  if (!organization) {
    throw new Error(`Missing organization ${user.organizationId}`);
  }

  return { user, organization };
}
