/**
 * What this file does:
 * Authenticates users against the seeded credential store and chooses the correct post-login portal.
 * What calls it:
 * `src/app/api/auth/login/route.ts`.
 * What it calls:
 * User repository lookups, password verification, and audit logging.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Returning the full user record to the client instead of a minimized session payload and portal hint.
 */

import { AuthenticationError } from "@/lib/http/api-errors";
import { verifyPassword } from "@/lib/auth/passwords";
import { isGrantorRole } from "@/lib/auth/permissions";
import { addAuditEntry } from "@/repositories/auditRepository";
import { findUserByEmail, requireOrganizationById } from "@/repositories/userRepository";

export function loginUser(email: string, password: string): {
  userId: string;
  portal: "grantor" | "grantee";
  userName: string;
  organizationName: string;
} {
  const user = findUserByEmail(email);
  if (!user) {
    throw new AuthenticationError("Invalid email or password");
  }

  // ⚠️ SENIOR NOTE: Password verification belongs before portal selection so auth failures do not leak role or account existence.
  const validPassword = verifyPassword(password, user.passwordSalt, user.passwordHash);
  if (!validPassword) {
    throw new AuthenticationError("Invalid email or password");
  }

  const organization = requireOrganizationById(user.organizationId);
  const portal = isGrantorRole(user.role) ? "grantor" : "grantee";

  addAuditEntry({
    actorUserId: user.id,
    actorOrganizationId: user.organizationId,
    action: "LOGIN",
    entityType: "USER",
    entityId: user.id,
    detail: `User ${user.email} authenticated into the ${portal} portal`,
  });

  return {
    userId: user.id,
    portal,
    userName: user.name,
    organizationName: organization.name,
  };
}
