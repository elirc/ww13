# Guided Reading Path

## Step 1 - src/types/domain.ts
**Why read this:** This is the vocabulary of the whole app.
**What to look for:** The difference between base records like `ApplicationRecord` and richer view shapes like `ApplicationSnapshot`.
**What to trace:** Repositories such as `src/repositories/applicationRepository.ts` build these shapes, and services like `src/services/grantReviewService.ts` consume them.
**What a junior would likely miss:** Status enums are not UI labels; they are load-bearing workflow contracts.

## Step 2 - src/lib/db/seed-data.ts
**Why read this:** The demo data shows how the entities actually relate.
**What to look for:** How `grantorOrganizationId` and `granteeOrganizationId` thread through opportunities, applications, and awards.
**What to trace:** `src/lib/db/store.ts` clones this file, and every repository reads from the cloned store.
**What a junior would likely miss:** Seed data is part of the architecture here because it demonstrates the intended ownership model.

## Step 3 - src/lib/auth/session.ts
**Why read this:** This is the raw session mechanism.
**What to look for:** `createSessionCookieValue()` and `verifySessionCookieValue()` plus the signature check order.
**What to trace:** `src/services/authService.ts` creates sessions indirectly through the login route, and `src/lib/auth/request-context.ts` verifies them.
**What a junior would likely miss:** Cookie signing is not optional if the cookie carries authorization context.

## Step 4 - src/lib/auth/request-context.ts
**Why read this:** This is the server boundary that turns an HTTP cookie into a trusted actor.
**What to look for:** `getRequestContextFromCookieHeader()` and `requireAuthorizedContext()`.
**What to trace:** API routes call this file first; it calls `src/repositories/userRepository.ts` and `src/lib/auth/permissions.ts`.
**What a junior would likely miss:** Auth and authorization are deliberately combined at the route boundary so services do not need to guess whether context is trusted.

## Step 5 - src/lib/auth/permissions.ts
**Why read this:** It is the centralized RBAC matrix.
**What to look for:** `permissionMatrix`, `canPerform()`, and `assertCan()`.
**What to trace:** `src/lib/auth/request-context.ts` calls it, and every route selects an action name instead of writing role checks inline.
**What a junior would likely miss:** The action names are part of the public server contract inside the codebase.

## Step 6 - src/lib/validation/application-schemas.ts
**Why read this:** It shows the validation boundary before business logic.
**What to look for:** `parseCreateApplicationInput()` and the cross-field budget-total rule.
**What to trace:** `src/app/api/grantee/applications/route.ts` calls it before `src/services/granteeApplicationService.ts`.
**What a junior would likely miss:** Cross-field validation belongs here, not in React or in the repository.

## Step 7 - src/repositories/applicationRepository.ts
**Why read this:** It is a good example of repository responsibilities.
**What to look for:** `listGranteeApplications()`, `createApplication()`, and `toSnapshot()`.
**What to trace:** `src/services/granteeApplicationService.ts` and `src/services/dashboardService.ts` call it; it calls `src/lib/db/store.ts` and `src/repositories/opportunityRepository.ts`.
**What a junior would likely miss:** Snapshot builders are where N+1-style query thinking starts, even in an in-memory store.

## Step 8 - src/services/granteeApplicationService.ts
**Why read this:** It owns one of the clearest workflow transitions in the system.
**What to look for:** `createGrantApplication()` vs `submitGrantApplication()`.
**What to trace:** Routes in `src/app/api/grantee/applications` call this file, and it calls repositories plus `src/repositories/auditRepository.ts`.
**What a junior would likely miss:** Submission is not just a status flip; it rechecks ownership and opportunity state.

## Step 9 - src/services/grantReviewService.ts
**Why read this:** This is where the application-to-award transition happens.
**What to look for:** `decideGrantApplication()` and the coupling between decision status and award creation.
**What to trace:** `src/app/api/grantor/applications/[applicationId]/decision/route.ts` calls it; it calls `src/repositories/applicationRepository.ts` and `src/repositories/awardRepository.ts`.
**What a junior would likely miss:** Awarding is a workflow transition, not just a different application status.

## Step 10 - src/repositories/awardRepository.ts
**Why read this:** It contains the densest persistence logic in the project.
**What to look for:** `createAwardPackage()`, `replaceBudgetAllocations()`, and `assertAwardCloseoutReady()`.
**What to trace:** `src/services/grantReviewService.ts`, `src/services/awardManagementService.ts`, and `src/services/reportingService.ts` call it.
**What a junior would likely miss:** Related records like budgets, reporting periods, compliance requirements, and closeout tasks must move together conceptually.

## Step 11 - src/services/reportingService.ts
**Why read this:** It shows how child records and parent workflow state stay synchronized.
**What to look for:** `submitAwardReport()` and `approveAwardReport()`.
**What to trace:** Routes under `src/app/api/grantee/reporting-periods` and `src/app/api/grantor/reports` call it; it calls `src/repositories/reportingRepository.ts` and `src/repositories/awardRepository.ts`.
**What a junior would likely miss:** Approval is authorized against the award's grantor organization, not the report record in isolation.

## Step 12 - src/services/dashboardService.ts
**Why read this:** This file shows how to keep pages thin without pushing business logic into React.
**What to look for:** `getGrantorDashboard()` and `getGranteeDashboard()`.
**What to trace:** `src/app/grantor/page.tsx` and `src/app/grantee/page.tsx` call it; it calls multiple repositories.
**What a junior would likely miss:** Dashboard aggregation is a service concern because scoping and metrics are business meaning, not just presentation.
