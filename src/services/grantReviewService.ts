/**
 * What this file does:
 * Handles grantor review decisions and the transition from application to award.
 * What calls it:
 * `src/app/api/grantor/applications/[applicationId]/decision/route.ts`.
 * What it calls:
 * Application and award repositories plus audit logging.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Updating the application status and creating the award in separate code paths without treating them as one business decision.
 */

import { ConflictError, NotFoundError } from "@/lib/http/api-errors";
import { addAuditEntry } from "@/repositories/auditRepository";
import {
  recordApplicationDecision,
  requireApplicationById,
} from "@/repositories/applicationRepository";
import { createAwardPackage } from "@/repositories/awardRepository";
import type { RequestContext } from "@/types/domain";

export function decideGrantApplication(
  context: RequestContext,
  input: {
    applicationId: string;
    decision: "AWARD" | "REJECT";
    notes: string | null;
    awardAmount: number | null;
  },
) {
  const application = requireApplicationById(input.applicationId);

  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    application.grantorOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Application not found in your grantor workspace");
  }

  if (!["SUBMITTED", "UNDER_REVIEW"].includes(application.status)) {
    throw new ConflictError("Only submitted applications can receive a decision");
  }

  // ⚠️ SENIOR NOTE: Decision recording and award creation are one logical transition; splitting them invites partially completed review states.
  const updatedApplication = recordApplicationDecision({
    applicationId: input.applicationId,
    status: input.decision === "AWARD" ? "AWARDED" : "REJECTED",
    decisionNotes: input.notes,
    decisionedByUserId: context.user.id,
  });

  const award =
    input.decision === "AWARD"
      ? createAwardPackage({
          applicationId: input.applicationId,
          awardAmount: input.awardAmount ?? updatedApplication.amountRequested,
        })
      : null;

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "APPLICATION_DECIDED",
    entityType: "APPLICATION",
    entityId: updatedApplication.id,
    detail: `Decision ${input.decision} recorded for application ${updatedApplication.title}`,
  });

  return {
    application: updatedApplication,
    award,
  };
}
