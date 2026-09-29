/**
 * What this file does:
 * Validates award management payloads such as budget allocations, subawards, reports, and closeout actions.
 * What calls it:
 * Award and reporting API routes.
 * What it calls:
 * Shared validation helpers.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Allowing partial budget updates without re-validating the full allocation picture.
 */

import {
  ensureObject,
  requireArray,
  requireEnum,
  requireNumber,
  requireString,
} from "@/lib/validation/base";

export interface BudgetAllocationInput {
  category: string;
  allocatedAmount: number;
  spentAmount: number;
}

export interface CreateSubawardInput {
  partnerName: string;
  amount: number;
}

export interface SubmitReportInput {
  narrative: string;
  totalSpent: number;
}

export interface CloseoutActionInput {
  action: "START" | "COMPLETE";
}

function parseBudgetAllocation(input: unknown): BudgetAllocationInput {
  const record = ensureObject(input, "Budget allocation must be an object");

  return {
    category: requireString(record, "category", "Budget category"),
    allocatedAmount: requireNumber(record, "allocatedAmount", "Allocated amount"),
    spentAmount: requireNumber(record, "spentAmount", "Spent amount"),
  };
}

export function parseBudgetAllocationInput(input: unknown): BudgetAllocationInput[] {
  const record = ensureObject(input, "Budget payload must be an object");
  // ⚠️ SENIOR NOTE: Replacing the full budget as one validated payload is safer than accepting piecemeal row updates from the client.
  return requireArray(record, "allocations", "Allocations").map(parseBudgetAllocation);
}

export function parseCreateSubawardInput(input: unknown): CreateSubawardInput {
  const record = ensureObject(input, "Subaward payload must be an object");

  return {
    partnerName: requireString(record, "partnerName", "Partner name"),
    amount: requireNumber(record, "amount", "Subaward amount"),
  };
}

export function parseSubmitReportInput(input: unknown): SubmitReportInput {
  const record = ensureObject(input, "Report payload must be an object");

  return {
    narrative: requireString(record, "narrative", "Narrative"),
    totalSpent: requireNumber(record, "totalSpent", "Total spent"),
  };
}

export function parseCloseoutActionInput(input: unknown): CloseoutActionInput {
  const record = ensureObject(input, "Closeout payload must be an object");

  return {
    action: requireEnum(record, "action", "Action", ["START", "COMPLETE"] as const),
  };
}
