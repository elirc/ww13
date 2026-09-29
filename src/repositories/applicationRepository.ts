/**
 * What this file does:
 * Implements application reads and writes, including budget-line expansion for snapshots.
 * What calls it:
 * Application, review, and dashboard services.
 * What it calls:
 * The in-memory store plus `src/repositories/opportunityRepository.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Filtering grantee application reads by opportunity alone instead of the requesting organization as well.
 */

import { NotFoundError } from "@/lib/http/api-errors";
import { mutateStore, readStore } from "@/lib/db/store";
import { createId } from "@/lib/utils/ids";
import { requireOpportunityById } from "@/repositories/opportunityRepository";
import type {
  ApplicationBudgetLineRecord,
  ApplicationRecord,
  ApplicationSnapshot,
} from "@/types/domain";

function toSnapshot(application: ApplicationRecord): ApplicationSnapshot {
  const opportunity = requireOpportunityById(application.opportunityId);
  const program = readStore().grantPrograms.find((item) => item.id === opportunity.programId);

  if (!program) {
    throw new NotFoundError("Grant program not found");
  }

  return {
    ...application,
    opportunity: {
      ...opportunity,
      program,
    },
    budgetLines: readStore().applicationBudgetLines.filter(
      (line) => line.applicationId === application.id,
    ),
    documents: readStore().documents.filter(
      (document) =>
        document.entityType === "APPLICATION" && document.entityId === application.id,
    ),
  };
}

export function requireApplicationById(applicationId: string): ApplicationRecord {
  const application = readStore().applications.find((item) => item.id === applicationId);
  if (!application) {
    throw new NotFoundError("Application not found");
  }

  return application;
}

export function listGrantorApplications(grantorOrganizationId: string): ApplicationSnapshot[] {
  return readStore()
    .applications
    .filter((application) => application.grantorOrganizationId === grantorOrganizationId)
    .map(toSnapshot);
}

export function listGranteeApplications(granteeOrganizationId: string): ApplicationSnapshot[] {
  return readStore()
    .applications
    // ⚠️ SENIOR NOTE: Grantee reads must scope on grantee organization, not just opportunity visibility, or cross-org application leakage becomes trivial.
    .filter((application) => application.granteeOrganizationId === granteeOrganizationId)
    .map(toSnapshot);
}

export function createApplication(input: {
  opportunityId: string;
  granteeOrganizationId: string;
  createdByUserId: string;
  title: string;
  projectSummary: string;
  amountRequested: number;
  budgetLines: Array<{ category: string; amount: number }>;
}): ApplicationSnapshot {
  const opportunity = requireOpportunityById(input.opportunityId);

  const application: ApplicationRecord = {
    id: createId("app"),
    opportunityId: input.opportunityId,
    grantorOrganizationId: opportunity.grantorOrganizationId,
    granteeOrganizationId: input.granteeOrganizationId,
    title: input.title,
    projectSummary: input.projectSummary,
    amountRequested: input.amountRequested,
    status: "DRAFT",
    createdByUserId: input.createdByUserId,
    createdAt: new Date().toISOString(),
    submittedAt: null,
    decisionedAt: null,
    decisionedByUserId: null,
    decisionNotes: null,
  };

  const budgetLines: ApplicationBudgetLineRecord[] = input.budgetLines.map((line) => ({
    id: createId("abl"),
    applicationId: application.id,
    category: line.category,
    amount: line.amount,
  }));

  mutateStore((state) => {
    state.applications.unshift(application);
    state.applicationBudgetLines.push(...budgetLines);
  });

  return toSnapshot(application);
}

export function markApplicationSubmitted(applicationId: string): ApplicationSnapshot {
  return mutateStore((state) => {
    const application = state.applications.find((item) => item.id === applicationId);
    if (!application) {
      throw new NotFoundError("Application not found");
    }

    application.status = "SUBMITTED";
    application.submittedAt = new Date().toISOString();

    return toSnapshot(application);
  });
}

export function recordApplicationDecision(input: {
  applicationId: string;
  status: "AWARDED" | "REJECTED";
  decisionNotes: string | null;
  decisionedByUserId: string;
}): ApplicationSnapshot {
  return mutateStore((state) => {
    const application = state.applications.find((item) => item.id === input.applicationId);
    if (!application) {
      throw new NotFoundError("Application not found");
    }

    application.status = input.status;
    application.decisionNotes = input.decisionNotes;
    application.decisionedAt = new Date().toISOString();
    application.decisionedByUserId = input.decisionedByUserId;

    return toSnapshot(application);
  });
}
