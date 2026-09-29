/**
 * What this file does:
 * Applies business rules around creating and publishing grant opportunities.
 * What calls it:
 * Grantor opportunity routes and dashboard pages.
 * What it calls:
 * Opportunity repository functions plus audit logging.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Publishing an opportunity directly from the route without checking that the program belongs to the acting organization.
 */

import { ConflictError, NotFoundError } from "@/lib/http/api-errors";
import { addAuditEntry } from "@/repositories/auditRepository";
import {
  createOpportunity,
  listGrantProgramsForGrantor,
  listGrantorOpportunities,
  publishOpportunity,
  requireOpportunityById,
} from "@/repositories/opportunityRepository";
import type { RequestContext } from "@/types/domain";

export function listGrantorOpportunityWorkspace(context: RequestContext) {
  return {
    programs: listGrantProgramsForGrantor(context.organization.id),
    opportunities: listGrantorOpportunities(context.organization.id),
  };
}

export function createGrantOpportunity(
  context: RequestContext,
  input: {
    programId: string;
    title: string;
    summary: string;
    opensAt: string;
    closesAt: string;
    fundingFloor: number;
    fundingCeiling: number;
    reportingTemplateName: string;
  },
) {
  const matchingProgram = listGrantProgramsForGrantor(context.organization.id).find(
    (program) => program.id === input.programId,
  );

  if (!matchingProgram) {
    throw new NotFoundError("Grant program does not belong to this organization");
  }

  const opportunity = createOpportunity({
    ...input,
    grantorOrganizationId: context.organization.id,
    createdByUserId: context.user.id,
  });

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "OPPORTUNITY_CREATED",
    entityType: "OPPORTUNITY",
    entityId: opportunity.id,
    detail: `Created draft opportunity ${opportunity.title}`,
  });

  return opportunity;
}

export function publishGrantOpportunity(context: RequestContext, opportunityId: string) {
  const opportunity = requireOpportunityById(opportunityId);

  // ⚠️ SENIOR NOTE: Ownership checks must happen before status checks or you leak whether another grantor has a draft with this ID.
  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    opportunity.grantorOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Opportunity not found in your grantor workspace");
  }

  if (opportunity.status !== "DRAFT") {
    throw new ConflictError("Only draft opportunities can be published");
  }

  const published = publishOpportunity(opportunityId);

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "OPPORTUNITY_PUBLISHED",
    entityType: "OPPORTUNITY",
    entityId: published.id,
    detail: `Published opportunity ${published.title}`,
  });

  return published;
}
