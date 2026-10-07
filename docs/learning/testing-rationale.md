# Testing Rationale

The suite has four `node:test` files with one test each, run through `tsx` (`package.json` script `test`: `node node_modules/tsx/dist/cli.mjs --test tests/**/*.test.ts`). `tsx` is not declared in `package.json`, so the script only works where it is already installed. Every test that touches data calls `resetDemoStore()` in `beforeEach` (`tests/helpers/test-context.ts:6-8`, which wraps `resetStore` from `src/lib/db/store.ts:25-27`). The in-memory store is shared module state, so that reset is what keeps tests independent. This document does not report pass or fail results. Run the suite yourself.

`tests/helpers/test-context.ts` provides:
- `buildCookieHeader(userId)`, which creates a real signed cookie (`:10-12`);
- `createRequestContext(userId)`, which builds `{ user, organization }` straight from the repositories, without a cookie (`:14-26`).

## 1. `tests/routes/grantor-opportunity-route.test.ts`: "grantor endpoint guard rejects grantee role with a 403 authorization error"

**How it works:** It calls `requireAuthorizedContext(buildCookieHeader("user_grantee_admin"), "opportunity:manage")` (`:18-21`), then asserts the error is an `AuthorizationError` with `statusCode === 403` (`:22-26`).

**What it proves:** A real signed cookie for a grantee verifies, and the matrix rejects `opportunity:manage` for `GRANTEE_ADMIN`. Session signing, cookie parsing, the user and organization lookup, and `assertCan` all run unmocked.

**What it does not prove:** The file name says "route", but no route handler runs. Removing `requireAuthorizedContext` from `src/app/api/grantor/opportunities/route.ts` would not fail it. The JSON error shape from `handleRoute` and the 401 paths are untested.

**Better coverage:** Import `POST` from the route file and call it with a `Request` that carries the cookie header. That works here because routes take a plain `Request` and read `request.headers.get("cookie")`.

## 2. `tests/validation/application-schema.test.ts`: "application schema rejects mismatched budget totals"

**How it works:** It parses an application whose lines sum to 70,000 against a request of 100,000 (`:13-22`), and asserts `ValidationError` with a message matching `/sum of all budget lines/i` (`:23-27`).

**What it proves:** The cross-field rule (`src/lib/validation/application-schemas.ts:54-61`) fires with its specific message. Asserting on the message is stronger than asserting only that something threw.

**What it does not prove:** Float sums (for example `0.1 + 0.2` against `0.3`), numeric-string coercion, empty `budgetLines`, or the decide-input rules.

## 3. `tests/services/closeout-transition.test.ts`: "award closeout cannot complete while reporting and compliance work is still open"

**How it works:** Using the grantor admin's context, it calls `changeAwardCloseoutState(context, "award_eastside_2026", "COMPLETE")` and expects a `ConflictError` matching `/cannot complete closeout/i` (`:15-26`).

**What it proves:** The guard fires for the seeded award. That award has `period_q1` `OPEN`, `period_q2` `UPCOMING`, and `comp_2` `PENDING`.

**What it does not prove:** The happy path. No test closes an award successfully, and no code path in `src/` can make the seeded award ready (see `docs/architecture/domain-model.md`, finding 2). A version of `assertAwardCloseoutReady` that **always** threw would pass this test, and so would the real app's behavior today. The original rationale suggested testing "successful closeout after all requirements are satisfied". Doing that requires either mutating the store directly in the test or adding the missing endpoints.

## 4. `tests/services/grantee-data-isolation.test.ts`: "grantee dashboard only returns the current organization's applications"

**How it works:** It builds Eastside's dashboard and deep-equals the application ids to `["app_eastside_arts_capacity"]` (`:14-22`). The store also contains Harbor's `app_harbor_cross_org`.

**What it proves:** `listGranteeApplications` filters by `granteeOrganizationId`, and the dashboard uses it.

**What it does not prove:** Award, notification, or by-id isolation (for example, Eastside submitting Harbor's draft by id). There is no grantor-side test, even though a second grantor organization exists in the seed.

## 5. `tests/runtime-report-submit-atomicity.test.mjs` (runtime lab, not run by `npm test`)

**How it runs:** `node:test`, loaded through `tests/helpers/load-typescript.mjs`. It evaluates the **real** `src/repositories/reportingRepository.ts` with a stub store (`readStore`/`mutateStore` over a small `state` object) and a deterministic `createId` (`:7-18`). The `npm test` glob, `tests/**/*.test.ts`, does not match `.mjs`, so this file runs only when you invoke it directly with `node --experimental-vm-modules --test`.

**Five cases:**
- `:20-25`: `submitReport` with a missing period throws and leaves `reports` unchanged, so there is no orphan.
- `:27-33`: a valid submission inserts the report and sets the period to `SUBMITTED`.
- `:35-39`: `approveReport` on a report whose period is missing throws 404 `NOT_FOUND` and leaves the **entire** state byte-identical (a `JSON.stringify` comparison).
- `:40-42`: a valid approval updates the report (status, approver, timestamp) and the period.
- `:43-45`: a missing report throws 404 and changes nothing.

**What it proves:** The validate-then-mutate order in this repo's `reportingRepository.ts`. It would fail against the organized snapshot, where the report was written before the period lookup.

**What it does not prove:** Service-level ownership, HTTP behavior, or real transactional rollback. The store is a stub, as `astraupskill/VERIFICATION.md` also notes.

## Defects that no test would catch

| Defect | Location | Test that would catch it |
| --- | --- | --- |
| Seeded `SUBMITTED` application already has an award, so a second award is possible | `src/lib/db/seed-data.ts:181`, `src/services/grantReviewService.ts:39-41` | Call `decideGrantApplication` AWARD on the seed app and assert that a single award exists |
| `spentAmount: 0` rejected | `src/lib/validation/base.ts:55` | `parseBudgetAllocationInput` with `spentAmount: 0` should pass |
| Closeout `COMPLETE` without `START` | `src/services/awardManagementService.ts:103-127` | Make the store ready, call `COMPLETE` on an `ACTIVE` award, and expect a 409 |
| Reviewer awards an unbounded amount | `application-schemas.ts:76-79` | Award with an amount above `fundingCeiling` and expect rejection |
| Duplicate reminder notifications | `src/services/reminderJobService.ts:24-30` | Run twice and assert the reminder count |

## Exercises

1. **Goal:** Show that test 3 cannot distinguish "correct guard" from "guard that always throws".
   **Check:** Read `assertAwardCloseoutReady` (`src/repositories/awardRepository.ts:265-279`), then replace its body in your head with `throw new ConflictError("Award cannot complete closeout ...")`. The test still passes.
2. **Goal:** Write the happy-path closeout test on paper.
   **Check:** In the test, use `mutateStore` to set every `award_eastside_2026` period to `APPROVED` and every requirement to `SATISFIED`, then expect `status === "CLOSED"`. Note that this uses the store directly, because the app has no endpoint for those steps.
