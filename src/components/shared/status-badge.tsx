/**
 * What this file does:
 * Renders consistent visual treatment for workflow statuses across both portals.
 * What calls it:
 * Grantor and grantee overview components.
 * What it calls:
 * No downstream modules beyond React rendering.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Encoding status colors inline at each call site, which makes critical workflow states visually inconsistent.
 */

import type {
  ApplicationStatus,
  AwardStatus,
  ComplianceStatus,
  OpportunityStatus,
  ReportingPeriodStatus,
  ReportStatus,
} from "@/types/domain";

type SupportedStatus =
  | OpportunityStatus
  | ApplicationStatus
  | AwardStatus
  | ReportingPeriodStatus
  | ReportStatus
  | ComplianceStatus;

const statusClasses: Record<SupportedStatus, string> = {
  DRAFT: "bg-slate-100 text-slate-700",
  PUBLISHED: "bg-emerald-100 text-emerald-700",
  CLOSED: "bg-slate-800 text-white",
  SUBMITTED: "bg-amber-100 text-amber-700",
  UNDER_REVIEW: "bg-sky-100 text-sky-700",
  AWARDED: "bg-emerald-100 text-emerald-700",
  REJECTED: "bg-rose-100 text-rose-700",
  WITHDRAWN: "bg-slate-100 text-slate-600",
  ACTIVE: "bg-emerald-100 text-emerald-700",
  AT_RISK: "bg-rose-100 text-rose-700",
  CLOSEOUT_IN_PROGRESS: "bg-orange-100 text-orange-700",
  UPCOMING: "bg-indigo-100 text-indigo-700",
  OPEN: "bg-amber-100 text-amber-700",
  APPROVED: "bg-emerald-100 text-emerald-700",
  LATE: "bg-rose-100 text-rose-700",
  PENDING: "bg-amber-100 text-amber-700",
  SATISFIED: "bg-emerald-100 text-emerald-700",
  OVERDUE: "bg-rose-100 text-rose-700",
};

export function StatusBadge({ status }: { status: SupportedStatus }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${statusClasses[status]}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}
