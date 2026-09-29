/**
 * What this file does:
 * Stores report submissions and reporting-period status updates.
 * What calls it:
 * Reporting services, reminder jobs, and dashboard aggregation.
 * What it calls:
 * The store and ID helper.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Updating only the child report status and forgetting the parent reporting period, which leaves workflow views inconsistent.
 */

import { NotFoundError } from "@/lib/http/api-errors";
import { mutateStore, readStore } from "@/lib/db/store";
import { createId } from "@/lib/utils/ids";
import type { ExpenditureReportRecord, ReportingPeriodRecord } from "@/types/domain";

export function requireReportingPeriodById(reportingPeriodId: string): ReportingPeriodRecord {
  const period = readStore().reportingPeriods.find((item) => item.id === reportingPeriodId);
  if (!period) {
    throw new NotFoundError("Reporting period not found");
  }

  return period;
}

export function requireReportById(reportId: string): ExpenditureReportRecord {
  const report = readStore().reports.find((item) => item.id === reportId);
  if (!report) {
    throw new NotFoundError("Report not found");
  }

  return report;
}

export function submitReport(input: {
  reportingPeriodId: string;
  awardId: string;
  submittedByUserId: string;
  narrative: string;
  totalSpent: number;
}): ExpenditureReportRecord {
  const report: ExpenditureReportRecord = {
    id: createId("report"),
    reportingPeriodId: input.reportingPeriodId,
    awardId: input.awardId,
    submittedByUserId: input.submittedByUserId,
    narrative: input.narrative,
    totalSpent: input.totalSpent,
    submittedAt: new Date().toISOString(),
    status: "SUBMITTED",
    approvedAt: null,
    approvedByUserId: null,
  };

  mutateStore((state) => {
    const period = state.reportingPeriods.find((item) => item.id === input.reportingPeriodId);
    if (!period) {
      throw new NotFoundError("Reporting period not found");
    }

    state.reports.unshift(report);
    period.status = "SUBMITTED";
  });

  return report;
}

export function approveReport(reportId: string, approvedByUserId: string): ExpenditureReportRecord {
  return mutateStore((state) => {
    const report = state.reports.find((item) => item.id === reportId);
    if (!report) {
      throw new NotFoundError("Report not found");
    }

    const period = state.reportingPeriods.find((item) => item.id === report.reportingPeriodId);
    if (!period) {
      throw new NotFoundError("Reporting period not found");
    }

    report.status = "APPROVED";
    report.approvedAt = new Date().toISOString();
    report.approvedByUserId = approvedByUserId;

    // ⚠️ SENIOR NOTE: Parent period status must move with the child report or reporting dashboards will contradict the approval history.
    period.status = "APPROVED";
    return report;
  });
}
