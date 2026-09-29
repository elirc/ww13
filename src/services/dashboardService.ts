/**
 * What this file does:
 * Aggregates portal data into view models for the grantor and grantee dashboards.
 * What calls it:
 * `src/app/grantor/page.tsx` and `src/app/grantee/page.tsx`.
 * What it calls:
 * Feature services and notification repository lookups.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Calling repositories directly from pages and letting the view layer assemble business meaning ad hoc.
 */

import { listNotificationsForOrganization } from "@/repositories/auditRepository";
import { listGrantorAwards, listGranteeAwards } from "@/repositories/awardRepository";
import {
  listGrantorApplications,
  listGranteeApplications,
} from "@/repositories/applicationRepository";
import {
  listGrantProgramsForGrantor,
  listGrantorOpportunities,
  listPublishedOpportunities,
} from "@/repositories/opportunityRepository";
import type { RequestContext } from "@/types/domain";

export function getGrantorDashboard(context: RequestContext) {
  const programs = listGrantProgramsForGrantor(context.organization.id);
  const opportunities = listGrantorOpportunities(context.organization.id);
  const applications = listGrantorApplications(context.organization.id);
  const awards = listGrantorAwards(context.organization.id);
  const notifications = listNotificationsForOrganization(context.organization.id);

  return {
    programs,
    opportunities,
    applications,
    awards,
    notifications,
    metrics: {
      draftOpportunities: opportunities.filter((item) => item.status === "DRAFT").length,
      submittedApplications: applications.filter((item) => item.status === "SUBMITTED").length,
      activeAwards: awards.filter((item) => item.status !== "CLOSED").length,
      pendingReports: awards.flatMap((award) => award.reportingPeriods).filter((period) =>
        ["OPEN", "SUBMITTED", "LATE"].includes(period.status),
      ).length,
    },
  };
}

export function getGranteeDashboard(context: RequestContext) {
  const opportunities = listPublishedOpportunities();
  const applications = listGranteeApplications(context.organization.id);
  const awards = listGranteeAwards(context.organization.id);
  const notifications = listNotificationsForOrganization(context.organization.id);

  // ⚠️ SENIOR NOTE: Dashboard services are a common place to accidentally bypass scoping because they assemble "view data" instead of raw entities.
  return {
    opportunities,
    applications,
    awards,
    notifications,
    metrics: {
      openOpportunities: opportunities.length,
      submittedApplications: applications.filter((item) => item.status === "SUBMITTED").length,
      activeAwards: awards.filter((item) => item.status !== "CLOSED").length,
      openReportingPeriods: awards.flatMap((award) => award.reportingPeriods).filter(
        (period) => period.status === "OPEN",
      ).length,
    },
  };
}
