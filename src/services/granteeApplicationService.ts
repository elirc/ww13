/**
 * What this file does:
 * Owns grantee-side application creation and submission rules.
 * What calls it:
 * Grantee application routes and dashboard pages.
 * What it calls:
 * Opportunity/application repositories and audit logging.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Submitting against an unpublished opportunity because the UI hid it, instead of enforcing that rule server-side.
 */

import { ConflictError, NotFoundError } from "@/lib/http/api-errors";
import { addAuditEntry } from "@/repositories/auditRepository";
import {
  createApplication,
  listGranteeApplications,
  markApplicationSubmitted,
  requireApplicationById,
} from "@/repositories/applicationRepository";
import {
  listPublishedOpportunities,
  requireOpportunityById,
} from "@/repositories/opportunityRepository";
import type { RequestContext } from "@/types/domain";

export function listGranteeApplicationWorkspace(context: RequestContext) {
  return {
    opportunities: listPublishedOpportunities(),
    applications: listGranteeApplications(context.organization.id),
  };
}

export function createGrantApplication(
  context: RequestContext,
  input: {
    opportunityId: string;
    title: string;
    projectSummary: string;
    amountRequested: number;
    budgetLines: Array<{ category: string; amount: number }>;
  },
) {
  const opportunity = requireOpportunityById(input.opportunityId);
  if (opportunity.status !== "PUBLISHED") {
    throw new ConflictError("Applications can only be created for published opportunities");
  }

  const application = createApplication({
    ...input,
    granteeOrganizationId: context.organization.id,
    createdByUserId: context.user.id,
  });

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "APPLICATION_CREATED",
    entityType: "APPLICATION",
    entityId: application.id,
    detail: `Created draft application ${application.title}`,
  });

  return application;
}

export function submitGrantApplication(context: RequestContext, applicationId: string) {
  const application = requireApplicationById(applicationId);

  // ⚠️ SENIOR NOTE: Submission must check org ownership on the server or one grantee can finalize another grantee's draft by ID.
  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    application.granteeOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Application not found in your grantee workspace");
  }

  if (application.status !== "DRAFT") {
    throw new ConflictError("Only draft applications can be submitted");
  }

  const opportunity = requireOpportunityById(application.opportunityId);
  if (opportunity.status !== "PUBLISHED") {
    throw new ConflictError("Opportunity is not open for submissions");
  }

  const submitted = markApplicationSubmitted(applicationId);

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "APPLICATION_SUBMITTED",
    entityType: "APPLICATION",
    entityId: submitted.id,
    detail: `Submitted application ${submitted.title}`,
  });

  return submitted;
}
