/**
 * What this file does:
 * Validates application creation, submission, and decision payloads.
 * What calls it:
 * Application and review API routes.
 * What it calls:
 * Shared validation primitives.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Accepting nested budget line arrays without validating each item, which creates broken downstream totals.
 */

import { ValidationError } from "@/lib/http/api-errors";
import {
  ensureObject,
  optionalString,
  requireArray,
  requireEnum,
  requireNumber,
  requireString,
} from "@/lib/validation/base";

export interface ApplicationBudgetLineInput {
  category: string;
  amount: number;
}

export interface CreateApplicationInput {
  opportunityId: string;
  title: string;
  projectSummary: string;
  amountRequested: number;
  budgetLines: ApplicationBudgetLineInput[];
}

export interface DecideApplicationInput {
  decision: "AWARD" | "REJECT";
  notes: string | null;
  awardAmount: number | null;
}

function parseBudgetLine(input: unknown): ApplicationBudgetLineInput {
  const record = ensureObject(input, "Budget line must be an object");

  return {
    category: requireString(record, "category", "Budget category"),
    amount: requireNumber(record, "amount", "Budget amount"),
  };
}

export function parseCreateApplicationInput(input: unknown): CreateApplicationInput {
  const record = ensureObject(input, "Application payload must be an object");
  const budgetLines = requireArray(record, "budgetLines", "Budget lines").map(parseBudgetLine);
  const amountRequested = requireNumber(record, "amountRequested", "Amount requested");
  const totalBudget = budgetLines.reduce((sum, line) => sum + line.amount, 0);

  // ⚠️ SENIOR NOTE: This equality check prevents the application total from diverging from the reviewable line-item budget.
  if (totalBudget !== amountRequested) {
    throw new ValidationError("Amount requested must equal the sum of all budget lines", {
      field: "amountRequested",
    });
  }

  return {
    opportunityId: requireString(record, "opportunityId", "Opportunity"),
    title: requireString(record, "title", "Application title"),
    projectSummary: requireString(record, "projectSummary", "Project summary"),
    amountRequested,
    budgetLines,
  };
}

export function parseDecideApplicationInput(input: unknown): DecideApplicationInput {
  const record = ensureObject(input, "Decision payload must be an object");
  const decision = requireEnum(record, "decision", "Decision", ["AWARD", "REJECT"] as const);
  const notes = optionalString(record, "notes");
  const awardAmount =
    record.awardAmount === undefined || record.awardAmount === null
      ? null
      : requireNumber(record, "awardAmount", "Award amount");

  if (decision === "AWARD" && !awardAmount) {
    throw new ValidationError("Award amount is required when awarding", { field: "awardAmount" });
  }

  return { decision, notes, awardAmount };
}
