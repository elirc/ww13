# Domain Model

```mermaid
erDiagram
  Organization ||--o{ User : employs
  Organization ||--o{ GrantProgram : owns
  GrantProgram ||--o{ Opportunity : contains
  Opportunity ||--o{ Application : receives
  Application ||--o{ ApplicationBudgetLine : includes
  Application ||--|| Award : may_create
  Award ||--o{ AwardBudgetAllocation : allocates
  Award ||--o{ ReportingPeriod : schedules
  ReportingPeriod ||--o| ExpenditureReport : receives
  Award ||--o{ ComplianceRequirement : requires
  Award ||--o{ Subaward : funds
  Award ||--o{ CloseoutTask : closes
  Application ||--o{ Document : attaches
  Award ||--o{ Document : stores
  Organization ||--o{ Notification : receives
  User ||--o{ AuditEntry : creates
```

## Organization
Schema/model file: `src/types/domain.ts` - `OrganizationRecord`
Primary service file: `src/services/dashboardService.ts` for portal scoping and `src/services/authService.ts` for login context.

## User
Schema/model file: `src/types/domain.ts` - `UserRecord`
Primary service file: `src/services/authService.ts` - `loginUser()`.

## GrantProgram
Schema/model file: `src/types/domain.ts` - `GrantProgramRecord`
Primary service file: `src/services/grantorOpportunityService.ts` - `listGrantorOpportunityWorkspace()` and `createGrantOpportunity()`.

## Opportunity
Schema/model file: `src/types/domain.ts` - `OpportunityRecord`
Primary service file: `src/services/grantorOpportunityService.ts` - `createGrantOpportunity()` and `publishGrantOpportunity()`.

## Application
Schema/model file: `src/types/domain.ts` - `ApplicationRecord`
Primary service file: `src/services/granteeApplicationService.ts` - `createGrantApplication()` and `submitGrantApplication()`.

## ApplicationBudgetLine
Schema/model file: `src/types/domain.ts` - `ApplicationBudgetLineRecord`
Primary service file: `src/services/granteeApplicationService.ts` because application creation validates and persists the full budget payload in one step.

## Award
Schema/model file: `src/types/domain.ts` - `AwardRecord`
Primary service file: `src/services/grantReviewService.ts` creates awards through `decideGrantApplication()`, and `src/services/awardManagementService.ts` manages them after issuance.

## AwardBudgetAllocation
Schema/model file: `src/types/domain.ts` - `AwardBudgetAllocationRecord`
Primary service file: `src/services/awardManagementService.ts` - `updateAwardBudget()`.

## ReportingPeriod
Schema/model file: `src/types/domain.ts` - `ReportingPeriodRecord`
Primary service file: `src/services/reportingService.ts` - `submitAwardReport()` and `approveAwardReport()`.

## ExpenditureReport
Schema/model file: `src/types/domain.ts` - `ExpenditureReportRecord`
Primary service file: `src/services/reportingService.ts`.

## ComplianceRequirement
Schema/model file: `src/types/domain.ts` - `ComplianceRequirementRecord`
Primary service file: `src/services/awardManagementService.ts` because closeout readiness depends on these records through `assertAwardCloseoutReady()` in `src/repositories/awardRepository.ts`.

## Subaward
Schema/model file: `src/types/domain.ts` - `SubawardRecord`
Primary service file: `src/services/awardManagementService.ts` - `createAwardSubaward()`.

## CloseoutTask
Schema/model file: `src/types/domain.ts` - `CloseoutTaskRecord`
Primary service file: `src/services/awardManagementService.ts` - `changeAwardCloseoutState()`.

## Document
Schema/model file: `src/types/domain.ts` - `DocumentRecord`
Primary service file: Documents are surfaced through `src/repositories/applicationRepository.ts` and `src/repositories/awardRepository.ts` snapshot builders.

## Notification
Schema/model file: `src/types/domain.ts` - `NotificationRecord`
Primary service file: `src/services/reminderJobService.ts` - `runReportingReminderJob()`.

## AuditEntry
Schema/model file: `src/types/domain.ts` - `AuditEntryRecord`
Primary service file: `src/repositories/auditRepository.ts` - `addAuditEntry()`, called by auth, opportunity, application, review, award, reporting, and job services.
