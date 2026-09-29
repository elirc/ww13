/**
 * What this file does:
 * Simulates a background reporting-reminder job that scans for due periods and writes notifications.
 * What calls it:
 * `src/app/api/jobs/report-reminders/route.ts`.
 * What it calls:
 * Audit logging, notifications, and the reporting/award repositories.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Making the job email everyone without first deriving organization-scoped recipients from the award.
 */

import { addAuditEntry, addNotification } from "@/repositories/auditRepository";
import { listGrantorAwards } from "@/repositories/awardRepository";
import type { RequestContext } from "@/types/domain";

export function runReportingReminderJob(context: RequestContext) {
  const awards = listGrantorAwards(context.organization.id);
  const duePeriods = awards.flatMap((award) =>
    award.reportingPeriods
      .filter((period) => period.status === "OPEN" || period.status === "LATE")
      .map((period) => ({ award, period })),
  );

  duePeriods.forEach(({ award, period }) => {
    addNotification({
      organizationId: award.granteeOrganizationId,
      title: `Reporting reminder for ${award.title}`,
      message: `${period.label} using template "${period.templateName}" is still awaiting submission or approval.`,
    });
  });

  addNotification({
    organizationId: context.organization.id,
    title: "Reporting reminder job completed",
    message: `Created ${duePeriods.length} grantee reminder notification(s) for currently open reporting periods.`,
  });

  addAuditEntry({
    actorUserId: context.user.id,
    actorOrganizationId: context.organization.id,
    action: "REMINDER_JOB_RAN",
    entityType: "JOB",
    entityId: "report-reminders",
    detail: `Generated ${duePeriods.length} reporting reminders`,
  });

  return {
    remindersCreated: duePeriods.length,
  };
}
