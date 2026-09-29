/**
 * What this file does:
 * Builds the authenticated request context used by routes and other pure server-side modules.
 * What calls it:
 * API route handlers and pure tests before they call services.
 * What it calls:
 * `src/lib/auth/session.ts`, `src/repositories/userRepository.ts`, and the permission matrix.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Checking only for a user ID and forgetting to hydrate the owning organization, which weakens data isolation decisions everywhere else.
 */

import { AuthenticationError, AuthorizationError } from "@/lib/http/api-errors";
import {
  assertCan,
  isGrantorRole,
  isGranteeRole,
  type PermissionAction,
} from "@/lib/auth/permissions";
import { getSessionCookieName, verifySessionCookieValue } from "@/lib/auth/session";
import { findOrganizationById, findUserById } from "@/repositories/userRepository";
import type { RequestContext } from "@/types/domain";

function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }

  return cookieHeader
    .split(";")
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce<Record<string, string>>((accumulator, cookiePair) => {
      const [key, ...valueParts] = cookiePair.split("=");
      accumulator[key] = valueParts.join("=");
      return accumulator;
    }, {});
}

export function getRequestContextFromCookieHeader(cookieHeader: string | null): RequestContext {
  const cookieMap = parseCookieHeader(cookieHeader);
  const payload = verifySessionCookieValue(cookieMap[getSessionCookieName()]);

  if (!payload) {
    throw new AuthenticationError();
  }

  const user = findUserById(payload.userId);
  if (!user) {
    throw new AuthenticationError();
  }

  const organization = findOrganizationById(user.organizationId);
  if (!organization) {
    throw new AuthenticationError("Authenticated user is missing an organization");
  }

  return { user, organization };
}

export function requireAuthorizedContext(
  cookieHeader: string | null,
  action: PermissionAction,
): RequestContext {
  const context = getRequestContextFromCookieHeader(cookieHeader);
  // ⚠️ SENIOR NOTE: Authorization belongs here at the boundary so routes cannot accidentally call services with an unchecked context.
  assertCan(context, action);
  return context;
}

export function assertGrantorPortalAccess(context: RequestContext): void {
  if (!isGrantorRole(context.user.role)) {
    throw new AuthorizationError("This portal is only available to grantor roles");
  }
}

export function assertGranteePortalAccess(context: RequestContext): void {
  if (!isGranteeRole(context.user.role)) {
    throw new AuthorizationError("This portal is only available to grantee roles");
  }
}
