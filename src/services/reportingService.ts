/**
 * What this file does:
 * Coordinates report submission and approval across grantee and grantor workflows.
 * What calls it:
 * Reporting API routes and portal pages.
 * What it calls:
 * Award/reporting repositories plus audit logging.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Approving a report without confirming the acting organization owns the underlying award.
 */

import { ConflictError, NotFoundError } from "@/lib/http/api-errors";
import { addAuditEntry } from "@/repositories/auditRepository";
import { listGranteeAwards, requireAwardById } from "@/repositories/awardRepository";
import {
  approveReport,
  requireReportById,
  requireReportingPeriodById,
  submitReport,
} from "@/repositories/reportingRepository";
import type { RequestContext } from "@/types/domain";

export function listGranteeAwardWorkspace(context: RequestContext) {
  return listGranteeAwards(context.organization.id);
}

export function submitAwardReport(
  context: RequestContext,
  reportingPeriodId: string,
  input: { narrative: string; totalSpent: number },
) {
  const period = requireReportingPeriodById(reportingPeriodId);
  const award = requireAwardById(period.awardId);

  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    award.granteeOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Reporting period not found in your grantee workspace");
  }

  if (period.status !== "OPEN") {
    throw new ConflictError("Only open reporting periods can accept submissions");
  }

  const report = submitReport({
    reportingPeriodId,
    awardId: award.id,
    submittedByUserId: context.user.id,
    narrative: input.narrative,
    totalSpent: input.totalSpent,
  });

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "REPORT_SUBMITTED",
    entityType: "REPORT",
    entityId: report.id,
    detail: `Submitted report for ${period.label}`,
  });

  return report;
}

export function approveAwardReport(context: RequestContext, reportId: string) {
  const report = requireReportById(reportId);
  const award = requireAwardById(report.awardId);

  // ⚠️ SENIOR NOTE: Approval must authorize on the award's grantor org, not on the report submitter, or reviewers can approve foreign reports.
  if (
    context.user.role !== "PLATFORM_ADMIN" &&
    award.grantorOrganizationId !== context.organization.id
  ) {
    throw new NotFoundError("Report not found in your grantor workspace");
  }

  if (report.status !== "SUBMITTED") {
    throw new ConflictError("Only submitted reports can be approved");
  }

  const approved = approveReport(reportId, context.user.id);

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "REPORT_APPROVED",
    entityType: "REPORT",
    entityId: reportId,
    detail: `Approved report ${reportId} for award ${award.title}`,
  });

  return approved;
}
