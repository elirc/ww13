/**
 * What this file does:
 * Implements grant opportunity queries and mutations.
 * What calls it:
 * Opportunity services and dashboard aggregation.
 * What it calls:
 * `src/lib/db/store.ts` and `src/lib/utils/ids.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Forgetting to filter grantor-owned opportunities by organization, which leaks another funder's pipeline.
 */

import { NotFoundError } from "@/lib/http/api-errors";
import { mutateStore, readStore } from "@/lib/db/store";
import { createId } from "@/lib/utils/ids";
import type {
  GrantProgramRecord,
  OpportunityRecord,
  OpportunitySnapshot,
} from "@/types/domain";

function requireProgram(programId: string): GrantProgramRecord {
  const program = readStore().grantPrograms.find((item) => item.id === programId);
  if (!program) {
    throw new NotFoundError("Grant program not found");
  }

  return program;
}

function toSnapshot(opportunity: OpportunityRecord): OpportunitySnapshot {
  return {
    ...opportunity,
    program: requireProgram(opportunity.programId),
  };
}

export function listGrantProgramsForGrantor(grantorOrganizationId: string): GrantProgramRecord[] {
  return readStore().grantPrograms.filter(
    (program) => program.grantorOrganizationId === grantorOrganizationId,
  );
}

export function listGrantorOpportunities(grantorOrganizationId: string): OpportunitySnapshot[] {
  return readStore()
    .opportunities
    // ⚠️ SENIOR NOTE: This organization filter is the only thing standing between one grantor and another grantor's unpublished drafts.
    .filter((opportunity) => opportunity.grantorOrganizationId === grantorOrganizationId)
    .map(toSnapshot);
}

export function listPublishedOpportunities(): OpportunitySnapshot[] {
  return readStore()
    .opportunities
    .filter((opportunity) => opportunity.status === "PUBLISHED")
    .map(toSnapshot);
}

export function requireOpportunityById(opportunityId: string): OpportunityRecord {
  const opportunity = readStore().opportunities.find((item) => item.id === opportunityId);
  if (!opportunity) {
    throw new NotFoundError("Opportunity not found");
  }

  return opportunity;
}

export function createOpportunity(input: {
  grantorOrganizationId: string;
  programId: string;
  title: string;
  summary: string;
  opensAt: string;
  closesAt: string;
  fundingFloor: number;
  fundingCeiling: number;
  reportingTemplateName: string;
  createdByUserId: string;
}): OpportunitySnapshot {
  const program = requireProgram(input.programId);

  const opportunity: OpportunityRecord = {
    id: createId("opp"),
    grantorOrganizationId: input.grantorOrganizationId,
    programId: input.programId,
    title: input.title,
    summary: input.summary,
    status: "DRAFT",
    opensAt: input.opensAt,
    closesAt: input.closesAt,
    fundingFloor: input.fundingFloor,
    fundingCeiling: input.fundingCeiling,
    reportingTemplateName: input.reportingTemplateName,
    createdByUserId: input.createdByUserId,
    createdAt: new Date().toISOString(),
    publishedAt: null,
  };

  mutateStore((state) => {
    state.opportunities.unshift(opportunity);
  });

  return {
    ...opportunity,
    program,
  };
}

export function publishOpportunity(opportunityId: string): OpportunitySnapshot {
  const publishedAt = new Date().toISOString();

  return mutateStore((state) => {
    const opportunity = state.opportunities.find((item) => item.id === opportunityId);
    if (!opportunity) {
      throw new NotFoundError("Opportunity not found");
    }

    opportunity.status = "PUBLISHED";
    opportunity.publishedAt = publishedAt;

    return toSnapshot(opportunity);
  });
}
