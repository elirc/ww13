/**
 * What this file does:
 * Validates grant opportunity creation requests.
 * What calls it:
 * `src/app/api/grantor/opportunities/route.ts`.
 * What it calls:
 * Shared validation helpers.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Validating only form presence and forgetting cross-field rules like funding floor versus ceiling.
 */

import { ValidationError } from "@/lib/http/api-errors";
import {
  ensureObject,
  requireDateString,
  requireNumber,
  requireString,
} from "@/lib/validation/base";

export interface CreateOpportunityInput {
  programId: string;
  title: string;
  summary: string;
  opensAt: string;
  closesAt: string;
  fundingFloor: number;
  fundingCeiling: number;
  reportingTemplateName: string;
}

export function parseCreateOpportunityInput(input: unknown): CreateOpportunityInput {
  const record = ensureObject(input, "Opportunity payload must be an object");
  const opensAt = requireDateString(record, "opensAt", "Open date");
  const closesAt = requireDateString(record, "closesAt", "Close date");
  const fundingFloor = requireNumber(record, "fundingFloor", "Funding floor");
  const fundingCeiling = requireNumber(record, "fundingCeiling", "Funding ceiling");

  // ⚠️ SENIOR NOTE: Cross-field validation belongs in the schema boundary, not after persistence, or bad drafts leak into downstream workflows.
  if (new Date(opensAt) >= new Date(closesAt)) {
    throw new ValidationError("Close date must be after open date", { field: "closesAt" });
  }

  if (fundingFloor > fundingCeiling) {
    throw new ValidationError("Funding floor cannot exceed funding ceiling", { field: "fundingFloor" });
  }

  return {
    programId: requireString(record, "programId", "Program"),
    title: requireString(record, "title", "Title"),
    summary: requireString(record, "summary", "Summary"),
    opensAt,
    closesAt,
    fundingFloor,
    fundingCeiling,
    reportingTemplateName: requireString(record, "reportingTemplateName", "Reporting template"),
  };
}
