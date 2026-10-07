# Flow Traces

Each flow starts at a button in one of the two portal components and ends with an in-memory store write. All client calls go through `useApiMutation().run(path, body)` (`src/hooks/use-api-mutation.ts:28-57`), which:
- POSTs JSON (`:32-38`);
- reads the `{ ok, data | error }` envelope (`:40-42`);
- shows `error.message` on failure (`:44-47`);
- otherwise calls `router.refresh()` (`:51-55`), which re-renders the server page and re-runs the dashboard service.

`run` returns before the request finishes, because the work happens inside `startPendingTransition(async ...)`. Callers that `await run(...)` (for example `grantor-portal.tsx:69`) do not wait for the server.

---

## Flow 1: A grantor creates and publishes an opportunity

1. `OpportunityCreator` (`src/components/grantor/grantor-portal.tsx:51`) calls `run("/api/grantor/opportunities", form)` (`:69`).
2. `src/app/api/grantor/opportunities/route.ts:30-39`: `opportunity:manage`, then `parseCreateOpportunityInput`.
3. `createGrantOpportunity` (`src/services/grantorOpportunityService.ts:30-67`): program ownership check, `createOpportunity` (`DRAFT`), and the `OPPORTUNITY_CREATED` audit entry.
4. After the refresh, the draft row shows a Publish button (`grantor-portal.tsx:490-494`). It calls `/api/grantor/opportunities/:id/publish`.
5. `publish/route.ts:20-27`, then `publishGrantOpportunity` (`grantorOpportunityService.ts:69-96`): ownership check (404), `DRAFT` check (409), `publishOpportunity` sets `PUBLISHED` and `publishedAt` (`src/repositories/opportunityRepository.ts:108-122`), and the `OPPORTUNITY_PUBLISHED` audit entry.

**Exercises**
- **Goal:** Find whether a reviewer can create opportunities.
  **Check:** `opportunity:manage` lists only `PLATFORM_ADMIN` and `GRANTOR_ADMIN` (`src/lib/auth/permissions.ts:25`), so a reviewer gets 403. `grantor-portal.tsx` contains no role checks at all. `<OpportunityCreator>` is rendered unconditionally (`:444`), so a reviewer sees a form whose every submit is rejected.
- **Goal:** Confirm that a grantor from another organization cannot publish City Arts' draft.
  **Check:** `publishGrantOpportunity` compares `opportunity.grantorOrganizationId` before the status check (`:73-78`), so the response is 404, not 409, and does not reveal the draft's status.

---

## Flow 2: A grantee creates and submits an application

1. `ApplicationCreator` (`src/components/grantee/grantee-portal.tsx:49`) calls `run("/api/grantee/applications", { opportunityId, title, projectSummary, amountRequested, budgetLines })` (`:67`).
2. `src/app/api/grantee/applications/route.ts:30-39`: `application:create`, then `parseCreateApplicationInput` (`src/lib/validation/application-schemas.ts:50-70`). Budget lines must be non-empty and positive, and their sum must equal `amountRequested` (`:54-61`).
3. `createGrantApplication` (`src/services/granteeApplicationService.ts:33-64`): the opportunity must be `PUBLISHED` (`:43-46`). Then `createApplication` (`src/repositories/applicationRepository.ts:70-111`) inserts the `DRAFT` application and its budget lines, and the `APPLICATION_CREATED` audit entry is written.
4. Draft rows show Submit (`grantee-portal.tsx:337-341`), which calls `.../submit`.
5. `submitGrantApplication` (`granteeApplicationService.ts:66-98`): ownership, then `DRAFT`, then opportunity `PUBLISHED`, then `markApplicationSubmitted`, then the audit entry.

**Exercises**
- **Goal:** Find two business rules this flow does not enforce.
  **Check:** `createGrantApplication` reads `opportunity.status` only. It never compares `amountRequested` with `fundingFloor` and `fundingCeiling`, and never compares now with `opensAt` and `closesAt` (fields defined at `src/types/domain.ts:83-98`).
- **Goal:** Find whether a grantee can apply twice to the same opportunity.
  **Check:** No uniqueness check exists in `createApplication` or the service, so the answer is yes.

---

## Flow 3: An unauthorized grantee is rejected from a grantor-only action

1. `tests/routes/grantor-opportunity-route.test.ts:15-28` builds a real signed cookie for `user_grantee_admin` (`tests/helpers/test-context.ts:10-12`) and calls `requireAuthorizedContext(cookie, "opportunity:manage")`.
2. `src/lib/auth/request-context.ts:39-58`: the signature verifies, and the user and organization load.
3. `assertCan` (`permissions.ts:38-43`) throws `AuthorizationError` with status 403.
4. In a real request, `handleRoute` would serialize this as `{ ok: false, error: { code: "FORBIDDEN", ... } }`. The test does not exercise that step.

**Exercises**
- **Goal:** Write the 401 counterpart on paper.
  **Check:** Pass `null` as the cookie header. `parseCookieHeader(null)` returns `{}` (`request-context.ts:24-26`), `verifySessionCookieValue(undefined)` returns `null`, and `AuthenticationError` (401) is thrown at `:44`.

---

## Flow 4: A grantor awards an application and creates downstream records

1. The Award button (`grantor-portal.tsx:541-557`) sends `{ decision: "AWARD", notes: "Recommended for funding", awardAmount: application.amountRequested }`. It is rendered for `SUBMITTED` and `UNDER_REVIEW` applications.
2. `decision/route.ts:21-28`: `application:review` (admins **and reviewers**), then `parseDecideApplicationInput` (`application-schemas.ts:72-86`), which requires `awardAmount` when awarding.
3. `decideGrantApplication` (`src/services/grantReviewService.ts:21-72`): ownership, then status in `SUBMITTED` or `UNDER_REVIEW`, then `recordApplicationDecision` (`AWARDED`), then `createAwardPackage`, then the `APPLICATION_DECIDED` audit entry.
4. `createAwardPackage` (`src/repositories/awardRepository.ts:91-174`) inserts the award and its child rows (budgets, 4 periods, 2 compliance requirements, 2 closeout tasks) in one `mutateStore`.
5. The response is `{ application, award }`.

**Exercises**
- **Goal:** Reproduce the duplicate award with the seed.
  **Check:** `app_eastside_arts_capacity` is `SUBMITTED` (`src/lib/db/seed-data.ts:181`) but already has `award_eastside_2026` (`:213-214`). The Award button is shown, and the service's status check passes, so a second award is created.
- **Goal:** Find where the `awardAmount ?? amountRequested` fallback can trigger.
  **Check:** `grantReviewService.ts:55`. It never triggers through the API, because the parser rejects `AWARD` without an amount (`application-schemas.ts:81-83`). It is dead defensive code.

---

## Flow 5: A grantee submits a report and a grantor approves it

1. `ReportCreator` (`grantee-portal.tsx:170`) offers only `OPEN` periods (`:174`) and posts to `/api/grantee/reporting-periods/:id/reports` (`:202`).
2. `reports/route.ts:21-29`: `report:submit`, then `parseSubmitReportInput` (`src/lib/validation/award-schemas.ts:65-72`). `totalSpent` must be greater than 0.
3. `submitAwardReport` (`src/services/reportingService.ts:27-64`): period, then award, then grantee ownership, then period `OPEN`. `submitReport` (`src/repositories/reportingRepository.ts:35-67`) inserts the report and sets the period to `SUBMITTED`. Then the audit entry.
4. On the grantor side, the period row shows Approve when its related report is `SUBMITTED` (`grantor-portal.tsx:352-356`).
5. `approveAwardReport` (`reportingService.ts:66-94`): grantor ownership, then `SUBMITTED`, then `approveReport`, which sets both the report and the period to `APPROVED`.

**Exercises**
- **Goal:** Find what `totalSpent` affects.
  **Check:** Search for `totalSpent`. It is stored on the report (`reportingRepository.ts:48`), but no server code reads it afterwards, and it never updates `AwardBudgetAllocationRecord.spentAmount`, so budgets and reports are independent ledgers.
- **Goal:** Find how a grantee would ever report on Q2.
  **Check:** Nothing changes `UPCOMING` to `OPEN`, so Q2 never appears in `ReportCreator` (`:174`).

---

## Flow 6: The internal reminder job creates grantee notifications

1. The job button (`grantor-portal.tsx:452`) calls `run("/api/jobs/report-reminders", {})`.
2. `src/app/api/jobs/report-reminders/route.ts:16-24`: `job:run` (`PLATFORM_ADMIN` or `GRANTOR_ADMIN`). It is a normal user-authenticated route. There is no scheduler or service credential.
3. `runReportingReminderJob` (`src/services/reminderJobService.ts:16-50`) takes the caller's organization's awards (`listGrantorAwards`) and every period in `OPEN` or `LATE` (`:18-22`). For each it adds one notification for the grantee organization (`:24-30`). It then adds a summary notification for the grantor (`:32-36`) and a `REMINDER_JOB_RAN` audit entry.
4. The response is `{ remindersCreated }`.

**Exercises**
- **Goal:** Count the notifications after clicking twice with the seed.
  **Check:** One `OPEN` period (`period_q1`, `seed-data.ts:234`), so each run creates 1 grantee notification and 1 grantor summary. Two clicks create four notifications. There is no de-duplication, and `LATE` is never set, so overdue periods get no special handling.
- **Goal:** Find whose awards a `PLATFORM_ADMIN` run covers.
  **Check:** `listGrantorAwards(context.organization.id)` (`:17`) uses the admin's own organization (City Arts Council), not the whole platform.
