/**
 * What this file does:
 * Owns grantor-side award management such as budgets, subawards, and closeout transitions.
 * What calls it:
 * Award API routes and the grantor portal page.
 * What it calls:
 * Award, reporting, and audit repositories.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating closeout as a UI flag instead of a guarded state transition with preconditions.
 */

import { ConflictError, NotFoundError } from "@/lib/http/api-errors";
import { addAuditEntry } from "@/repositories/auditRepository";
import {
  assertAwardCloseoutReady,
  createSubaward,
  listGrantorAwards,
  replaceBudgetAllocations,
  requireAwardById,
  updateAwardStatus,
} from "@/repositories/awardRepository";
import type { RequestContext } from "@/types/domain";

export function listGrantorAwardWorkspace(context: RequestContext) {
  return listGrantorAwards(context.organization.id);
}

export function updateAwardBudget(
  context: RequestContext,
  awardId: string,
  allocations: Array<{ category: string; allocatedAmount: number; spentAmount: number }>,
) {
  const award = requireAwardById(awardId);
  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    award.grantorOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Award not found in your grantor workspace");
  }

  const totalAllocated = allocations.reduce(
    (sum, allocation) => sum + allocation.allocatedAmount,
    0,
  );
  if (totalAllocated !== award.awardAmount) {
    throw new ConflictError("Budget allocations must total the award amount");
  }

  const updatedAward = replaceBudgetAllocations(awardId, allocations);

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "AWARD_BUDGET_UPDATED",
    entityType: "AWARD",
    entityId: awardId,
    detail: `Replaced budget allocations for award ${updatedAward.title}`,
  });

  return updatedAward;
}

export function createAwardSubaward(
  context: RequestContext,
  awardId: string,
  input: { partnerName: string; amount: number },
) {
  const award = requireAwardById(awardId);
  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    award.grantorOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Award not found in your grantor workspace");
  }

  const updatedAward = createSubaward({ awardId, ...input });

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "SUBAWARD_CREATED",
    entityType: "AWARD",
    entityId: awardId,
    detail: `Created subaward ${input.partnerName} for award ${updatedAward.title}`,
  });

  return updatedAward;
}

export function changeAwardCloseoutState(
  context: RequestContext,
  awardId: string,
  action: "START" | "COMPLETE",
) {
  const award = requireAwardById(awardId);
  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    award.grantorOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Award not found in your grantor workspace");
  }

  if (action === "START") {
    if (award.status === "CLOSED") {
      throw new ConflictError("Closed awards cannot re-enter closeout");
    }

    const updatedAward = updateAwardStatus({
      awardId,
      status: "CLOSEOUT_IN_PROGRESS",
      closeoutStartedAt: new Date().toISOString(),
    });

    addAuditEntry({
      actorUserId: context.user.id,
      actorOrganizationId: context.organization.id,
      action: "CLOSEOUT_STARTED",
      entityType: "AWARD",
      entityId: awardId,
      detail: `Started closeout for award ${updatedAward.title}`,
    });

    return updatedAward;
  }

  // ⚠️ SENIOR NOTE: Completing closeout without checking related reports and compliance data creates false-final records that are painful to unwind.
  assertAwardCloseoutReady(awardId);

  const updatedAward = updateAwardStatus({
    awardId,
    status: "CLOSED",
    closeoutCompletedAt: new Date().toISOString(),
  });

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "CLOSEOUT_COMPLETED",
    entityType: "AWARD",
    entityId: awardId,
    detail: `Completed closeout for award ${updatedAward.title}`,
  });

  return updatedAward;
}
