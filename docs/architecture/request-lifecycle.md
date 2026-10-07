# Request Lifecycle

Five requests traced from handler to store. Every route wraps its body in `handleRoute(async () => ...)` (`src/lib/http/route-helpers.ts:50-58`):

- A success returns `jsonOk(data, init)`, which is `{ ok: true, data }` (`:30-32`).
- Any thrown `ApiError` becomes `{ ok: false, error: { code, message, details } }` with its own status code (`:34-40`).
- Anything else is logged and becomes a 500 with the code `INTERNAL_SERVER_ERROR` (`:42-47`). That includes the `SyntaxError` thrown by `request.json()` on a malformed body.

---

## Request 1: A grantor creates a draft opportunity

`POST /api/grantor/opportunities`

1. `src/app/api/grantor/opportunities/route.ts:30-39`: `requireAuthorizedContext(request.headers.get("cookie"), "opportunity:manage")` runs **first** (`:32-35`), then the body is parsed.
2. `src/lib/auth/request-context.ts:60-68`: verify the cookie, then load the user and organization, then `assertCan` (`src/lib/auth/permissions.ts:38-43`).
3. `parseCreateOpportunityInput` (`src/lib/validation/opportunity-schemas.ts:31-57`): requires all fields. Dates must be parseable. Floor and ceiling must be numbers greater than 0. It cross-checks `opensAt < closesAt` (`:39-41`) and `floor <= ceiling` (`:43-45`). Failures throw `ValidationError` (**422**).
4. `createGrantOpportunity` (`src/services/grantorOpportunityService.ts:30-67`) confirms the program belongs to the caller's organization (`:43-49`, otherwise 404). It calls `createOpportunity` with `grantorOrganizationId` taken from the context, never from the body.
5. `createOpportunity` (`src/repositories/opportunityRepository.ts:67-106`) builds a `DRAFT` record with `createId("opp")` (`src/lib/utils/ids.ts:12-15`) and `unshift`s it into the store.
6. `addAuditEntry("OPPORTUNITY_CREATED")` (`grantorOpportunityService.ts:57-64`).
7. The response is **201** `{ ok: true, data: OpportunitySnapshot }` (`route.ts:37`).

---

## Request 2: A grantee submits a draft application

`POST /api/grantee/applications/:applicationId/submit` (no body)

1. `src/app/api/grantee/applications/[applicationId]/submit/route.ts:20-27`: `requireAuthorizedContext(..., "application:create")`. Submission reuses the create permission, so `GRANTEE_MANAGER` can submit.
2. `submitGrantApplication` (`src/services/granteeApplicationService.ts:66-98`):
   - `requireApplicationById`, unscoped (`src/repositories/applicationRepository.ts:46-53`);
   - checks ownership and returns 404 for a foreign application (`:70-75`);
   - requires status `DRAFT`, otherwise **409** (`:77-79`);
   - requires the opportunity to still be `PUBLISHED`, otherwise 409 (`:81-84`). Opportunities never leave `PUBLISHED`, so this check cannot fail today.
3. `markApplicationSubmitted` (`applicationRepository.ts:113-125`) sets `SUBMITTED` and `submittedAt`.
4. `addAuditEntry("APPLICATION_SUBMITTED")`.
5. The response is **200** with the `ApplicationSnapshot`.

---

## Request 3: A grantor approves a submitted expenditure report

`POST /api/grantor/reports/:reportId/approve` (no body)

1. `src/app/api/grantor/reports/[reportId]/approve/route.ts:20-27`: `requireAuthorizedContext(..., "report:approve")`. Admins and reviewers are allowed.
2. `approveAwardReport` (`src/services/reportingService.ts:66-94`):
   - `requireReportById`, then `requireAwardById(report.awardId)`;
   - authorizes against the **award's** `grantorOrganizationId` (`:71-76`), not against the report's submitter;
   - requires report status `SUBMITTED`, otherwise 409 (`:78-80`).
3. `approveReport` (`src/repositories/reportingRepository.ts:68-88`) runs inside one `mutateStore` callback:
   - looks up the report and the parent period first, and throws if either is missing (`:70-78`);
   - **then** sets the report to `APPROVED` with `approvedAt` and `approvedByUserId` (`:80-82`), and the period to `APPROVED` (`:85`).
4. `addAuditEntry("REPORT_APPROVED")`.
5. The response is **200** with the report record.

**Validate-then-mutate ordering:** `mutateStore` (`src/lib/db/store.ts:21-23`) has no rollback, so a throw after a mutation would leave it in place. This repo orders every lookup before any write. `submitReport` finds the period (`:56-59`) before it `unshift`s the report (`:61`). `approveReport` resolves both records before changing either one. The organized snapshot of this project mutated first. `tests/runtime-report-submit-atomicity.test.mjs` pins the corrected order (see `docs/learning/testing-rationale.md`, section 5).

---

## Request 4: A grantee hits a grantor-only endpoint

`POST /api/grantor/opportunities` with Casey's (`GRANTEE_ADMIN`) cookie

1. `route.ts:32-35`: `requireAuthorizedContext(..., "opportunity:manage")`.
2. `request-context.ts:64`: the context builds successfully because the cookie is valid.
3. `permissions.ts:40-42`: `GRANTEE_ADMIN` is not in `["PLATFORM_ADMIN", "GRANTOR_ADMIN"]`, so it throws `AuthorizationError("Role GRANTEE_ADMIN cannot perform opportunity:manage")`.
4. `route-helpers.ts:35-40` returns **403** `{ ok: false, error: { code: "FORBIDDEN", message: "Role GRANTEE_ADMIN cannot perform opportunity:manage" } }`.

The body is never parsed, because the auth call comes first.

---

## Request 5: A grantor tries to complete closeout too early

`POST /api/grantor/awards/:awardId/closeout` with `{ action: "COMPLETE" }`

1. `src/app/api/grantor/awards/[awardId]/closeout/route.ts:21-28`: `award:manage`, then `parseCloseoutActionInput` (`src/lib/validation/award-schemas.ts:74-80`), which allows only `START` or `COMPLETE`.
2. `changeAwardCloseoutState` (`src/services/awardManagementService.ts:90-145`) checks ownership (`:95-101`). Because the action is not `START`, it skips to `assertAwardCloseoutReady(awardId)` (`:127`). There is no check that closeout was ever started.
3. `assertAwardCloseoutReady` (`src/repositories/awardRepository.ts:265-279`) collects compliance requirements that are not `SATISFIED` and periods that are not `APPROVED`. If either list is non-empty it throws `ConflictError`.
4. The response is **409** `{ ok: false, error: { code: "CONFLICT", message: "Award cannot complete closeout while compliance requirements or reporting periods are still open" } }`.

For the seeded award this is permanent: `period_q2` is `UPCOMING`, `comp_2` is `PENDING`, and no endpoint changes either (see `docs/architecture/domain-model.md`).

---

## Exercises

1. **Goal:** Find a request where a 422 is impossible because auth runs first.
   **Check:** In any protected route, `requireAuthorizedContext` precedes `parse*Input`. A grantee sending `{}` to `POST /api/grantor/opportunities` gets 403, not 422.
2. **Goal:** Explain why Request 2's opportunity-status check is dead code today.
   **Check:** Search for writes to `opportunity.status`. The only one is `publishOpportunity` (`opportunityRepository.ts:117`), which sets `PUBLISHED`. Nothing sets `CLOSED`.
3. **Goal:** Predict the response for two quick clicks on "Approve" for the same report.
   **Check:** The first request sets `APPROVED`. The second fails the `status !== "SUBMITTED"` check (`reportingService.ts:78-80`) with 409. In a single Node process the two handlers cannot interleave inside these synchronous functions, so there is no race here. That stops being true once the store becomes an async database.
