/**
 * What this file does:
 * Implements award-centric persistence including budgets, compliance, closeout tasks, and subawards.
 * What calls it:
 * Award management, review, dashboard, and reporting services.
 * What it calls:
 * The in-memory store, ID helper, and application repository for parent lookups.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Updating an award without also checking related closeout/reporting records, which creates invalid lifecycle states.
 */

import { ConflictError, NotFoundError } from "@/lib/http/api-errors";
import { mutateStore, readStore } from "@/lib/db/store";
import { createId } from "@/lib/utils/ids";
import { requireApplicationById } from "@/repositories/applicationRepository";
import { requireOpportunityById } from "@/repositories/opportunityRepository";
import type {
  AwardBudgetAllocationRecord,
  AwardRecord,
  AwardSnapshot,
  CloseoutTaskRecord,
  ComplianceRequirementRecord,
  ReportingPeriodRecord,
  SubawardRecord,
} from "@/types/domain";

function buildAwardSnapshot(award: AwardRecord): AwardSnapshot {
  const application = requireApplicationById(award.applicationId);
  const opportunity = requireOpportunityById(award.opportunityId);
  const program = readStore().grantPrograms.find((item) => item.id === opportunity.programId);

  if (!program) {
    throw new NotFoundError("Grant program not found");
  }

  return {
    ...award,
    application: {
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
    },
    budgets: readStore().awardBudgetAllocations.filter((item) => item.awardId === award.id),
    reportingPeriods: readStore().reportingPeriods.filter(
      (item) => item.awardId === award.id,
    ),
    reports: readStore().reports.filter((item) => item.awardId === award.id),
    complianceRequirements: readStore().complianceRequirements.filter(
      (item) => item.awardId === award.id,
    ),
    closeoutTasks: readStore().closeoutTasks.filter((item) => item.awardId === award.id),
    subawards: readStore().subawards.filter((item) => item.awardId === award.id),
    documents: readStore().documents.filter(
      (document) => document.entityType === "AWARD" && document.entityId === award.id,
    ),
  };
}

export function requireAwardById(awardId: string): AwardRecord {
  const award = readStore().awards.find((item) => item.id === awardId);
  if (!award) {
    throw new NotFoundError("Award not found");
  }

  return award;
}

export function listGrantorAwards(grantorOrganizationId: string): AwardSnapshot[] {
  return readStore()
    .awards
    .filter((award) => award.grantorOrganizationId === grantorOrganizationId)
    .map(buildAwardSnapshot);
}

export function listGranteeAwards(granteeOrganizationId: string): AwardSnapshot[] {
  return readStore()
    .awards
    .filter((award) => award.granteeOrganizationId === granteeOrganizationId)
    .map(buildAwardSnapshot);
}

export function createAwardPackage(input: {
  applicationId: string;
  awardAmount: number;
}): AwardSnapshot {
  const application = requireApplicationById(input.applicationId);
  const opportunity = requireOpportunityById(application.opportunityId);

  const award: AwardRecord = {
    id: createId("award"),
    applicationId: application.id,
    opportunityId: opportunity.id,
    grantorOrganizationId: application.grantorOrganizationId,
    granteeOrganizationId: application.granteeOrganizationId,
    title: `${application.title} Award`,
    awardAmount: input.awardAmount,
    status: "ACTIVE",
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365).toISOString().slice(0, 10),
    closeoutStartedAt: null,
    closeoutCompletedAt: null,
    createdAt: new Date().toISOString(),
  };

  const baseBudgetLines = readStore().applicationBudgetLines.filter(
    (line) => line.applicationId === application.id,
  );
  const budgets: AwardBudgetAllocationRecord[] = baseBudgetLines.map((line) => ({
    id: createId("budget"),
    awardId: award.id,
    category: line.category,
    allocatedAmount: line.amount,
    spentAmount: 0,
  }));
  const reportingPeriods: ReportingPeriodRecord[] = [1, 2, 3, 4].map((quarter) => ({
    id: createId("period"),
    awardId: award.id,
    label: `Q${quarter}`,
    templateName: opportunity.reportingTemplateName,
    dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 90 * quarter)
      .toISOString()
      .slice(0, 10),
    status: quarter === 1 ? "OPEN" : "UPCOMING",
  }));
  const complianceRequirements: ComplianceRequirementRecord[] = [
    {
      id: createId("comp"),
      awardId: award.id,
      title: "Executed insurance certificate",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30).toISOString().slice(0, 10),
      status: "PENDING",
    },
    {
      id: createId("comp"),
      awardId: award.id,
      title: "Board-approved implementation budget",
      dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString().slice(0, 10),
      status: "PENDING",
    },
  ];
  const closeoutTasks: CloseoutTaskRecord[] = [
    {
      id: createId("closeout"),
      awardId: award.id,
      title: "Approve final report",
      status: "PENDING",
    },
    {
      id: createId("closeout"),
      awardId: award.id,
      title: "Confirm closeout certification",
      status: "PENDING",
    },
  ];

  mutateStore((state) => {
    state.awards.unshift(award);
    state.awardBudgetAllocations.push(...budgets);
    state.reportingPeriods.push(...reportingPeriods);
    state.complianceRequirements.push(...complianceRequirements);
    state.closeoutTasks.push(...closeoutTasks);
  });

  return buildAwardSnapshot(award);
}

export function replaceBudgetAllocations(
  awardId: string,
  allocations: Array<{ category: string; allocatedAmount: number; spentAmount: number }>,
): AwardSnapshot {
  return mutateStore((state) => {
    const award = state.awards.find((item) => item.id === awardId);
    if (!award) {
      throw new NotFoundError("Award not found");
    }

    // ⚠️ SENIOR NOTE: Budget replacements must delete old rows before insert or stale allocations will silently remain in the ledger.
    state.awardBudgetAllocations = state.awardBudgetAllocations.filter(
      (item) => item.awardId !== awardId,
    );

    state.awardBudgetAllocations.push(
      ...allocations.map((allocation) => ({
        id: createId("budget"),
        awardId,
        category: allocation.category,
        allocatedAmount: allocation.allocatedAmount,
        spentAmount: allocation.spentAmount,
      })),
    );

    return buildAwardSnapshot(award);
  });
}

export function createSubaward(input: {
  awardId: string;
  partnerName: string;
  amount: number;
}): AwardSnapshot {
  const subaward: SubawardRecord = {
    id: createId("subaward"),
    awardId: input.awardId,
    partnerName: input.partnerName,
    amount: input.amount,
    status: "DRAFT",
  };

  return mutateStore((state) => {
    const award = state.awards.find((item) => item.id === input.awardId);
    if (!award) {
      throw new NotFoundError("Award not found");
    }

    state.subawards.push(subaward);
    return buildAwardSnapshot(award);
  });
}

export function updateAwardStatus(input: {
  awardId: string;
  status: AwardRecord["status"];
  closeoutStartedAt?: string | null;
  closeoutCompletedAt?: string | null;
}): AwardSnapshot {
  return mutateStore((state) => {
    const award = state.awards.find((item) => item.id === input.awardId);
    if (!award) {
      throw new NotFoundError("Award not found");
    }

    award.status = input.status;
    if (input.closeoutStartedAt !== undefined) {
      award.closeoutStartedAt = input.closeoutStartedAt;
    }
    if (input.closeoutCompletedAt !== undefined) {
      award.closeoutCompletedAt = input.closeoutCompletedAt;
    }

    return buildAwardSnapshot(award);
  });
}

export function markCloseoutTaskDone(awardId: string, title: string): void {
  mutateStore((state) => {
    const task = state.closeoutTasks.find(
      (item) => item.awardId === awardId && item.title === title,
    );

    if (task) {
      task.status = "DONE";
    }
  });
}

export function assertAwardCloseoutReady(awardId: string): void {
  const award = requireAwardById(awardId);
  const openRequirements = readStore().complianceRequirements.filter(
    (item) => item.awardId === award.id && item.status !== "SATISFIED",
  );
  const openPeriods = readStore().reportingPeriods.filter(
    (item) => item.awardId === award.id && item.status !== "APPROVED",
  );

  if (openRequirements.length > 0 || openPeriods.length > 0) {
    throw new ConflictError(
      "Award cannot complete closeout while compliance requirements or reporting periods are still open",
    );
  }
}
