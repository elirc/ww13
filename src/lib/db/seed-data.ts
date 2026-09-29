/**
 * What this file does:
 * Defines the initial data set used by the in-memory repositories and demo login accounts.
 * What calls it:
 * `src/lib/db/store.ts` clones this data into the mutable runtime store.
 * What it calls:
 * `src/lib/auth/passwords.ts` to precompute password hashes.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating seed data as throwaway and skipping realistic cross-entity relationships, which weakens every downstream example.
 */

import { hashPassword } from "@/lib/auth/passwords";
import type { DatabaseState, UserRecord } from "@/types/domain";

function createUser(
  user: Omit<UserRecord, "passwordHash" | "passwordSalt">,
  plainPassword: string,
  salt: string,
): UserRecord {
  return {
    ...user,
    passwordSalt: salt,
    passwordHash: hashPassword(plainPassword, salt),
  };
}

const grantorOrgId = "org_grantor_cityarts";
const granteeOrgId = "org_grantee_eastside";
const secondGranteeOrgId = "org_grantee_harbor";
const secondGrantorOrgId = "org_grantor_statecivic";

export const demoCredentials = [
  {
    label: "Grantor admin",
    email: "grantor.admin@cityarts.test",
    password: "grantor-demo",
  },
  {
    label: "Grantor reviewer",
    email: "grantor.reviewer@cityarts.test",
    password: "review-demo",
  },
  {
    label: "Grantee admin",
    email: "grantee.admin@eastside.test",
    password: "grantee-demo",
  },
  {
    label: "Grantee manager",
    email: "grantee.manager@eastside.test",
    password: "manager-demo",
  },
  {
    label: "Platform admin",
    email: "platform.admin@platform.test",
    password: "platform-demo",
  },
] as const;

export const seedData: DatabaseState = {
  organizations: [
    { id: grantorOrgId, name: "City Arts Council", type: "GRANTOR" },
    { id: secondGrantorOrgId, name: "State Civic Innovation Office", type: "GRANTOR" },
    { id: granteeOrgId, name: "Eastside Youth Center", type: "GRANTEE" },
    { id: secondGranteeOrgId, name: "Harbor Community Health", type: "GRANTEE" },
  ],
  users: [
    createUser(
      {
        id: "user_platform_admin",
        organizationId: grantorOrgId,
        name: "Alex Platform",
        email: "platform.admin@platform.test",
        role: "PLATFORM_ADMIN",
      },
      "platform-demo",
      "salt-platform",
    ),
    createUser(
      {
        id: "user_grantor_admin",
        organizationId: grantorOrgId,
        name: "Jordan Grantor",
        email: "grantor.admin@cityarts.test",
        role: "GRANTOR_ADMIN",
      },
      "grantor-demo",
      "salt-grantor-admin",
    ),
    createUser(
      {
        id: "user_grantor_reviewer",
        organizationId: grantorOrgId,
        name: "Parker Reviewer",
        email: "grantor.reviewer@cityarts.test",
        role: "GRANTOR_REVIEWER",
      },
      "review-demo",
      "salt-grantor-reviewer",
    ),
    createUser(
      {
        id: "user_grantee_admin",
        organizationId: granteeOrgId,
        name: "Casey Grantee",
        email: "grantee.admin@eastside.test",
        role: "GRANTEE_ADMIN",
      },
      "grantee-demo",
      "salt-grantee-admin",
    ),
    createUser(
      {
        id: "user_grantee_manager",
        organizationId: granteeOrgId,
        name: "Riley Manager",
        email: "grantee.manager@eastside.test",
        role: "GRANTEE_MANAGER",
      },
      "manager-demo",
      "salt-grantee-manager",
    ),
  ],
  grantPrograms: [
    {
      id: "program_creative_capacity",
      grantorOrganizationId: grantorOrgId,
      name: "Creative Capacity Program",
      focusArea: "Community arts access",
    },
    {
      id: "program_digital_equity",
      grantorOrganizationId: secondGrantorOrgId,
      name: "Digital Equity Fund",
      focusArea: "Municipal technology access",
    },
  ],
  opportunities: [
    {
      id: "opp_arts_capacity_2026",
      programId: "program_creative_capacity",
      grantorOrganizationId: grantorOrgId,
      title: "Neighborhood Arts Capacity 2026",
      summary: "Flexible operating support for youth arts and culture programs.",
      status: "PUBLISHED",
      opensAt: "2026-03-01",
      closesAt: "2026-05-15",
      fundingFloor: 50000,
      fundingCeiling: 200000,
      reportingTemplateName: "Quarterly Expense + Narrative",
      createdByUserId: "user_grantor_admin",
      createdAt: "2026-02-15T10:00:00.000Z",
      publishedAt: "2026-02-20T12:00:00.000Z",
    },
    {
      id: "opp_arts_innovation_lab",
      programId: "program_creative_capacity",
      grantorOrganizationId: grantorOrgId,
      title: "Arts Innovation Lab Pilot",
      summary: "Pilot funding for artists and educators testing new community delivery models.",
      status: "DRAFT",
      opensAt: "2026-07-01",
      closesAt: "2026-08-15",
      fundingFloor: 20000,
      fundingCeiling: 75000,
      reportingTemplateName: "Monthly Pilot Metrics",
      createdByUserId: "user_grantor_admin",
      createdAt: "2026-04-01T09:15:00.000Z",
      publishedAt: null,
    },
  ],
  applications: [
    {
      id: "app_eastside_arts_capacity",
      opportunityId: "opp_arts_capacity_2026",
      grantorOrganizationId: grantorOrgId,
      granteeOrganizationId: granteeOrgId,
      title: "After-School Arts Expansion",
      projectSummary: "Scale after-school ceramics, dance, and mural labs across three neighborhoods.",
      amountRequested: 140000,
      status: "SUBMITTED",
      createdByUserId: "user_grantee_admin",
      createdAt: "2026-03-10T15:00:00.000Z",
      submittedAt: "2026-03-20T18:30:00.000Z",
      decisionedAt: null,
      decisionedByUserId: null,
      decisionNotes: null,
    },
    {
      id: "app_harbor_cross_org",
      opportunityId: "opp_arts_capacity_2026",
      grantorOrganizationId: grantorOrgId,
      granteeOrganizationId: secondGranteeOrgId,
      title: "Harbor Community Storytelling Clinic",
      projectSummary: "Integrate storytelling workshops into community health navigation.",
      amountRequested: 90000,
      status: "UNDER_REVIEW",
      createdByUserId: "user_grantee_admin",
      createdAt: "2026-03-11T15:00:00.000Z",
      submittedAt: "2026-03-18T18:30:00.000Z",
      decisionedAt: null,
      decisionedByUserId: null,
      decisionNotes: null,
    },
  ],
  applicationBudgetLines: [
    { id: "abl_1", applicationId: "app_eastside_arts_capacity", category: "Program staff", amount: 70000 },
    { id: "abl_2", applicationId: "app_eastside_arts_capacity", category: "Teaching artists", amount: 45000 },
    { id: "abl_3", applicationId: "app_eastside_arts_capacity", category: "Materials and supplies", amount: 25000 },
  ],
  awards: [
    {
      id: "award_eastside_2026",
      applicationId: "app_eastside_arts_capacity",
      opportunityId: "opp_arts_capacity_2026",
      grantorOrganizationId: grantorOrgId,
      granteeOrganizationId: granteeOrgId,
      title: "Eastside Youth Center 2026 Operating Award",
      awardAmount: 120000,
      status: "ACTIVE",
      startDate: "2026-07-01",
      endDate: "2027-06-30",
      closeoutStartedAt: null,
      closeoutCompletedAt: null,
      createdAt: "2026-04-01T14:00:00.000Z",
    },
  ],
  awardBudgetAllocations: [
    { id: "budget_1", awardId: "award_eastside_2026", category: "Program staff", allocatedAmount: 60000, spentAmount: 30000 },
    { id: "budget_2", awardId: "award_eastside_2026", category: "Teaching artists", allocatedAmount: 40000, spentAmount: 15000 },
    { id: "budget_3", awardId: "award_eastside_2026", category: "Supplies", allocatedAmount: 20000, spentAmount: 12000 },
  ],
  reportingPeriods: [
    { id: "period_q1", awardId: "award_eastside_2026", label: "Q1 FY26", templateName: "Quarterly Expense + Narrative", dueDate: "2026-09-30", status: "OPEN" },
    { id: "period_q2", awardId: "award_eastside_2026", label: "Q2 FY26", templateName: "Quarterly Expense + Narrative", dueDate: "2026-12-31", status: "UPCOMING" },
  ],
  reports: [],
  complianceRequirements: [
    { id: "comp_1", awardId: "award_eastside_2026", title: "Signed board-approved budget", dueDate: "2026-07-10", status: "SATISFIED" },
    { id: "comp_2", awardId: "award_eastside_2026", title: "Conflict of interest certification", dueDate: "2026-10-01", status: "PENDING" },
  ],
  closeoutTasks: [
    { id: "closeout_1", awardId: "award_eastside_2026", title: "Approve final expenditure report", status: "PENDING" },
    { id: "closeout_2", awardId: "award_eastside_2026", title: "Confirm asset inventory", status: "PENDING" },
  ],
  subawards: [
    { id: "subaward_1", awardId: "award_eastside_2026", partnerName: "Northside Artist Collective", amount: 18000, status: "ACTIVE" },
  ],
  documents: [
    { id: "doc_1", entityType: "APPLICATION", entityId: "app_eastside_arts_capacity", title: "IRS determination letter", category: "Eligibility", uploadedByUserId: "user_grantee_admin", uploadedAt: "2026-03-10T15:02:00.000Z" },
    { id: "doc_2", entityType: "AWARD", entityId: "award_eastside_2026", title: "Executed award agreement", category: "Award package", uploadedByUserId: "user_grantor_admin", uploadedAt: "2026-04-01T14:30:00.000Z" },
  ],
  notifications: [],
  auditEntries: [],
};
