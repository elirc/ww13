# Domain Model

There is no schema file. The model is the set of TypeScript interfaces in `src/types/domain.ts`, plus `DatabaseState` (`:222`), which is the shape of the in-memory store, and `seedData` (`src/lib/db/seed-data.ts:60`). Nothing enforces relations or uniqueness except the code that writes records.

```mermaid
erDiagram
  Organization ||--o{ User : employs
  Organization ||--o{ GrantProgram : "owns (grantor)"
  GrantProgram ||--o{ Opportunity : contains
  Opportunity ||--o{ Application : receives
  Application ||--o{ ApplicationBudgetLine : includes
  Application ||--o| Award : "may create"
  Award ||--o{ AwardBudgetAllocation : allocates
  Award ||--o{ ReportingPeriod : schedules
  ReportingPeriod ||--o{ ExpenditureReport : receives
  Award ||--o{ ComplianceRequirement : requires
  Award ||--o{ Subaward : funds
  Award ||--o{ CloseoutTask : "closes with"
  Application ||--o{ Document : attaches
  Award ||--o{ Document : stores
  Organization ||--o{ Notification : receives
  User ||--o{ AuditEntry : creates
```

`Application ||--o| Award` is "zero or one" by intent only. The seed contradicts it (see finding 1). `ReportingPeriod ||--o{ ExpenditureReport` is "many", because the period's `OPEN` check is the only thing preventing a second report, and the period moves to `SUBMITTED` after the first one.

## Status unions (`src/types/domain.ts:12-58`)

| Type | Values | Values actually written by code |
| --- | --- | --- |
| `OpportunityStatus` | `DRAFT`, `PUBLISHED`, `CLOSED` | `DRAFT` (create), `PUBLISHED` (publish). **`CLOSED` is never written** |
| `ApplicationStatus` | `DRAFT`, `SUBMITTED`, `UNDER_REVIEW`, `AWARDED`, `REJECTED`, `WITHDRAWN` | `DRAFT`, `SUBMITTED`, `AWARDED`, `REJECTED`. `UNDER_REVIEW` exists only in the seed. `WITHDRAWN` is never written |
| `AwardStatus` | `ACTIVE`, `AT_RISK`, `CLOSEOUT_IN_PROGRESS`, `CLOSED` | `ACTIVE`, `CLOSEOUT_IN_PROGRESS`, `CLOSED`. **`AT_RISK` is never written** |
| `ReportingPeriodStatus` | `UPCOMING`, `OPEN`, `SUBMITTED`, `APPROVED`, `LATE` | `OPEN` and `UPCOMING` (award creation), `SUBMITTED`, `APPROVED`. **Nothing moves `UPCOMING` to `OPEN`, and nothing ever writes `LATE`** |
| `ReportStatus` | `SUBMITTED`, `APPROVED` | both (there is no reject path) |
| `ComplianceStatus` | `PENDING`, `SATISFIED`, `OVERDUE` | `PENDING` only. `SATISFIED` exists only in the seed |
| `CloseoutTaskStatus` | `PENDING`, `DONE` | `PENDING`. `markCloseoutTaskDone` (`src/repositories/awardRepository.ts:253-263`) has no callers |
| `SubawardStatus` | `DRAFT`, `ACTIVE`, `CLOSED` | `DRAFT` (create) |

## Entities

Each entry gives the type, its owner fields, and who writes it.

- **`OrganizationRecord`** has a `type` of `GRANTOR` or `GRANTEE`. It is seed-only, with four organizations (`seed-data.ts:61-66`).
- **`UserRecord`** has one `organizationId`, one `role`, and `passwordSalt` / `passwordHash`. It is seed-only (`:67-123`). Read by `userRepository`.
- **`GrantProgramRecord`** has a `grantorOrganizationId`. It is seed-only. Opportunities must reference a program owned by the caller (`src/services/grantorOpportunityService.ts:43-49`).
- **`OpportunityRecord`** has a `grantorOrganizationId` and a funding range (`fundingFloor` / `fundingCeiling`). It is written by `createOpportunity` and `publishOpportunity` (`src/repositories/opportunityRepository.ts:67-122`).
- **`ApplicationRecord`** carries **both** `grantorOrganizationId` (copied from the opportunity, `src/repositories/applicationRepository.ts:84`) and `granteeOrganizationId`. It is written by `createApplication`, `markApplicationSubmitted`, and `recordApplicationDecision` (`:70-146`).
- **`ApplicationBudgetLineRecord`** is inserted with the application (`applicationRepository.ts:98-108`). The parser enforces that the lines sum to `amountRequested` (`src/lib/validation/application-schemas.ts:54-61`).
- **`AwardRecord`** carries both organization ids, copied from the application (`src/repositories/awardRepository.ts:102-103`). `startDate` is today and `endDate` is today plus 365 days (`:107-108`). It is written by `createAwardPackage`, `updateAwardStatus`, and `replaceBudgetAllocations`.
- **`AwardBudgetAllocationRecord`** is copied from the budget lines with `spentAmount: 0` (`awardRepository.ts:117-123`). The whole set is replaced by `replaceBudgetAllocations` (`:176-203`).
- **`ReportingPeriodRecord`** gets four rows per new award, with due dates at 90, 180, 270, and 360 days (`:124-133`).
- **`ExpenditureReportRecord`** is written by `submitReport` and `approveReport` (`src/repositories/reportingRepository.ts:35-89`).
- **`ComplianceRequirementRecord`** and **`CloseoutTaskRecord`**: two of each per new award (`awardRepository.ts:134-163`). No code path updates either.
- **`SubawardRecord`** is appended by `createSubaward` (`:205-227`).
- **`DocumentRecord`** is seed-only (`seed-data.ts:249-252`). Snapshot builders read it (`applicationRepository.ts:39-42`, `awardRepository.ts:62-64`).
- **`NotificationRecord`** is written by the reminder job (`src/services/reminderJobService.ts:24-36`) through `addNotification` (`src/repositories/auditRepository.ts:41-57`).
- **`AuditEntryRecord`**: `action` is a union of 13 values (`domain.ts:45-58`). It is written by `addAuditEntry` (`auditRepository.ts:20-39`), and no endpoint or page reads it.

## Lifecycle as implemented

```
Opportunity: DRAFT --publish--> PUBLISHED                        (CLOSED unreachable)
Application: DRAFT --submit--> SUBMITTED --decide--> AWARDED | REJECTED
Award:       ACTIVE --START--> CLOSEOUT_IN_PROGRESS --COMPLETE--> CLOSED
             ACTIVE ------------------COMPLETE----------------> CLOSED   (START is optional)
Period:      OPEN --submit--> SUBMITTED --approve--> APPROVED
             UPCOMING (stuck)
```

`changeAwardCloseoutState` (`src/services/awardManagementService.ts:90-145`) does not require `CLOSEOUT_IN_PROGRESS` before `COMPLETE`, and lets `START` run again on an award that is already in closeout (it overwrites `closeoutStartedAt`). `COMPLETE` on an award that is already `CLOSED` passes as long as `assertAwardCloseoutReady` passes, and writes a second `CLOSEOUT_COMPLETED` audit row.

## Invariants: where each lives

| Invariant | Enforced by |
| --- | --- |
| Budget lines sum to the request | `parseCreateApplicationInput` (`application-schemas.ts:54-61`), using float `!==` |
| Award allocations sum to the award | `updateAwardBudget` (`awardManagementService.ts:41-47`), using float `!==` |
| Opens before closes; floor at or below ceiling | `parseCreateOpportunityInput` (`src/lib/validation/opportunity-schemas.ts:39-45`) |
| Request within the funding range | **not enforced** |
| Application window | **not enforced** |
| One award per application | **not enforced**. The status check (`grantReviewService.ts:39-41`) is the only guard |
| Subawards at or below the award amount | **not enforced** |
| Closeout requires approved periods and satisfied compliance | `assertAwardCloseoutReady` (`awardRepository.ts:265-279`). It does **not** consider closeout tasks |

## Senior review findings

1. **The seed allows a duplicate award.** `app_eastside_arts_capacity` has status `"SUBMITTED"` (`seed-data.ts:181`), yet `award_eastside_2026` already references it (`:213-226`). The grantor portal shows Award and Reject buttons for `SUBMITTED` applications (`src/components/grantor/grantor-portal.tsx:541`), so clicking Award creates a **second** award for the same application.
2. **Closeout is unreachable for any award created at runtime.** `assertAwardCloseoutReady` needs every reporting period `APPROVED` and every compliance requirement `SATISFIED`. A new award has three `UPCOMING` periods that nothing ever opens, and two `PENDING` requirements that nothing ever satisfies. The seeded award has the same problem: Q2 is `UPCOMING` (`seed-data.ts:235`) and `comp_2` is `PENDING` (`:240`).
3. **New awards cannot have their budget edited.** `createAwardPackage` sets `spentAmount: 0`, and `requireNumber` rejects any value `<= 0` (`src/lib/validation/base.ts:55`). The portal's budget form sends the current `spentAmount` (`grantor-portal.tsx:273`), so saving a fresh award's budget returns 422 "Spent amount must be a positive number".
4. **Float equality on money.** `0.1 + 0.2 !== 0.3`, so budgets with cents can fail the sum checks.

## Exercises

1. **Goal:** Prove finding 2 by reading code alone.
   **Check:** Search `src/` for code that assigns `status = "OPEN"` or `"SATISFIED"`. `period.status` is assigned only in `reportingRepository.ts:62` (`SUBMITTED`) and `:85` (`APPROVED`). No compliance status is ever assigned.
2. **Goal:** Find the one status in each union that only the seed produces.
   **Check:** `UNDER_REVIEW` (`app_harbor_cross_org`, `seed-data.ts:190-204`), `SATISFIED` compliance (`:239`), and `ACTIVE` subaward (`:247`).
3. **Goal:** Explain why a grantee cannot pick which grantor sees their application.
   **Check:** `createApplication` copies `grantorOrganizationId` from the opportunity (`applicationRepository.ts:79-84`). The client never sends that field.
