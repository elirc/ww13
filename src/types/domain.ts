/**
 * What this file does:
 * Defines the core domain types and status enums for the entire grant platform.
 * What calls it:
 * Repositories, services, route handlers, and portal pages import these shared types.
 * What it calls:
 * This file is type-only and does not call into other modules.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mixing UI-only fields into the core records, which makes the database boundary hard to reason about later.
 */

export type OrganizationType = "GRANTOR" | "GRANTEE";

export type Role =
  | "PLATFORM_ADMIN"
  | "GRANTOR_ADMIN"
  | "GRANTOR_REVIEWER"
  | "GRANTEE_ADMIN"
  | "GRANTEE_MANAGER";

export type OpportunityStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type ApplicationStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "AWARDED"
  | "REJECTED"
  | "WITHDRAWN";
export type AwardStatus =
  | "ACTIVE"
  | "AT_RISK"
  | "CLOSEOUT_IN_PROGRESS"
  | "CLOSED";
export type ReportingPeriodStatus =
  | "UPCOMING"
  | "OPEN"
  | "SUBMITTED"
  | "APPROVED"
  | "LATE";
export type ReportStatus = "SUBMITTED" | "APPROVED";
export type ComplianceStatus = "PENDING" | "SATISFIED" | "OVERDUE";
export type CloseoutTaskStatus = "PENDING" | "DONE";
export type SubawardStatus = "DRAFT" | "ACTIVE" | "CLOSED";
export type DocumentEntityType = "APPLICATION" | "AWARD" | "REPORT";
export type AuditAction =
  | "LOGIN"
  | "OPPORTUNITY_CREATED"
  | "OPPORTUNITY_PUBLISHED"
  | "APPLICATION_CREATED"
  | "APPLICATION_SUBMITTED"
  | "APPLICATION_DECIDED"
  | "AWARD_BUDGET_UPDATED"
  | "SUBAWARD_CREATED"
  | "REPORT_SUBMITTED"
  | "REPORT_APPROVED"
  | "CLOSEOUT_STARTED"
  | "CLOSEOUT_COMPLETED"
  | "REMINDER_JOB_RAN";

export interface OrganizationRecord {
  id: string;
  name: string;
  type: OrganizationType;
}

export interface UserRecord {
  id: string;
  organizationId: string;
  name: string;
  email: string;
  role: Role;
  passwordSalt: string;
  passwordHash: string;
}

export interface GrantProgramRecord {
  id: string;
  grantorOrganizationId: string;
  name: string;
  focusArea: string;
}

export interface OpportunityRecord {
  id: string;
  programId: string;
  grantorOrganizationId: string;
  title: string;
  summary: string;
  status: OpportunityStatus;
  opensAt: string;
  closesAt: string;
  fundingFloor: number;
  fundingCeiling: number;
  reportingTemplateName: string;
  createdByUserId: string;
  createdAt: string;
  publishedAt: string | null;
}

export interface ApplicationRecord {
  id: string;
  opportunityId: string;
  grantorOrganizationId: string;
  granteeOrganizationId: string;
  title: string;
  projectSummary: string;
  amountRequested: number;
  status: ApplicationStatus;
  createdByUserId: string;
  createdAt: string;
  submittedAt: string | null;
  decisionedAt: string | null;
  decisionedByUserId: string | null;
  decisionNotes: string | null;
}

export interface ApplicationBudgetLineRecord {
  id: string;
  applicationId: string;
  category: string;
  amount: number;
}

export interface AwardRecord {
  id: string;
  applicationId: string;
  opportunityId: string;
  grantorOrganizationId: string;
  granteeOrganizationId: string;
  title: string;
  awardAmount: number;
  status: AwardStatus;
  startDate: string;
  endDate: string;
  closeoutStartedAt: string | null;
  closeoutCompletedAt: string | null;
  createdAt: string;
}

export interface AwardBudgetAllocationRecord {
  id: string;
  awardId: string;
  category: string;
  allocatedAmount: number;
  spentAmount: number;
}

export interface ReportingPeriodRecord {
  id: string;
  awardId: string;
  label: string;
  templateName: string;
  dueDate: string;
  status: ReportingPeriodStatus;
}

export interface ExpenditureReportRecord {
  id: string;
  reportingPeriodId: string;
  awardId: string;
  submittedByUserId: string;
  narrative: string;
  totalSpent: number;
  submittedAt: string;
  status: ReportStatus;
  approvedAt: string | null;
  approvedByUserId: string | null;
}

export interface ComplianceRequirementRecord {
  id: string;
  awardId: string;
  title: string;
  dueDate: string;
  status: ComplianceStatus;
}

export interface CloseoutTaskRecord {
  id: string;
  awardId: string;
  title: string;
  status: CloseoutTaskStatus;
}

export interface SubawardRecord {
  id: string;
  awardId: string;
  partnerName: string;
  amount: number;
  status: SubawardStatus;
}

export interface DocumentRecord {
  id: string;
  entityType: DocumentEntityType;
  entityId: string;
  title: string;
  category: string;
  uploadedByUserId: string;
  uploadedAt: string;
}

export interface NotificationRecord {
  id: string;
  organizationId: string;
  title: string;
  message: string;
  createdAt: string;
}

export interface AuditEntryRecord {
  id: string;
  actorUserId: string;
  actorOrganizationId: string;
  action: AuditAction;
  entityType: string;
  entityId: string;
  createdAt: string;
  detail: string;
}

export interface DatabaseState {
  organizations: OrganizationRecord[];
  users: UserRecord[];
  grantPrograms: GrantProgramRecord[];
  opportunities: OpportunityRecord[];
  applications: ApplicationRecord[];
  applicationBudgetLines: ApplicationBudgetLineRecord[];
  awards: AwardRecord[];
  awardBudgetAllocations: AwardBudgetAllocationRecord[];
  reportingPeriods: ReportingPeriodRecord[];
  reports: ExpenditureReportRecord[];
  complianceRequirements: ComplianceRequirementRecord[];
  closeoutTasks: CloseoutTaskRecord[];
  subawards: SubawardRecord[];
  documents: DocumentRecord[];
  notifications: NotificationRecord[];
  auditEntries: AuditEntryRecord[];
}

export interface RequestContext {
  user: UserRecord;
  organization: OrganizationRecord;
}

export interface OpportunitySnapshot extends OpportunityRecord {
  program: GrantProgramRecord;
}

export interface ApplicationSnapshot extends ApplicationRecord {
  opportunity: OpportunitySnapshot;
  budgetLines: ApplicationBudgetLineRecord[];
  documents: DocumentRecord[];
}

export interface AwardSnapshot extends AwardRecord {
  application: ApplicationSnapshot;
  budgets: AwardBudgetAllocationRecord[];
  reportingPeriods: ReportingPeriodRecord[];
  reports: ExpenditureReportRecord[];
  complianceRequirements: ComplianceRequirementRecord[];
  closeoutTasks: CloseoutTaskRecord[];
  subawards: SubawardRecord[];
  documents: DocumentRecord[];
}
