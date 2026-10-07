# Load-Bearing Files

These are the files where a small mistake becomes a data leak, a forged identity, or a corrupted grant record. For each: what calls it (verified by import search), what breaks, a likely junior mistake, and one current weakness with a line reference.

## `src/lib/auth/request-context.ts` (80 lines)

- **What it does:** It turns a raw `Cookie` header into `{ user, organization }` and enforces the action matrix.
- **What calls it:** All 14 protected route files (16 handlers), `src/lib/auth/page-context.ts`, the grantor and grantee pages (portal assertions), and `tests/routes/grantor-opportunity-route.test.ts`.
- **What it calls:** `session.ts`, `permissions.ts`, and `userRepository`.
- **What breaks if wrong:** If it skipped `findOrganizationById`, services would compare ownership against `undefined`. If it skipped `assertCan`, the whole matrix would be dead.
- **Likely junior mistake:** Authenticating the user but not attaching the organization.
- **Current weakness:** The portal assertions (`:70-80`) treat `PLATFORM_ADMIN` as both a grantor and a grantee, and it has a single home organization.

## `src/lib/auth/session.ts` (84 lines)

- **What it does:** It signs and verifies `base64url(JSON).hmac` cookies with an 8-hour expiry.
- **What calls it:** The login and logout routes, `request-context.ts`, `page-context.ts`, and `tests/helpers/test-context.ts`.
- **What it calls:** `node:crypto` only.
- **What breaks if wrong:** If the payload were parsed before the signature check, attacker JSON would reach the parser. If the secret leaked, anyone could forge any user.
- **Likely junior mistake:** Comparing signatures with `===`. This file uses `timingSafeEqual` with a length guard (`:61-67`).
- **Current weakness:** It falls back to a public default secret (`:16`), there is no `Secure` flag (`:75`), and logout cannot revoke a cookie.

## `src/lib/validation/application-schemas.ts` (86 lines)

- **What it does:** It parses create and decide payloads, including the budget-sum rule.
- **What calls it:** `src/app/api/grantee/applications/route.ts`, the decision route, and `tests/validation/application-schema.test.ts`.
- **What it calls:** `src/lib/validation/base.ts`.
- **What breaks if wrong:** Applications whose totals do not match their line items would reach reviewers.
- **Likely junior mistake:** Validating fields one at a time and skipping the cross-field sum.
- **Current weakness:** It uses float `!==` (`:57`), and `awardAmount` has no upper bound (`:76-79`).

## `src/repositories/applicationRepository.ts` (146 lines)

- **What it does:** Application lookups, the two scoped lists, inserts, transitions, and snapshot assembly.
- **What calls it:** `granteeApplicationService`, `grantReviewService`, `dashboardService`, and `awardRepository`.
- **What it calls:** `store.ts`, `ids.ts`, and `opportunityRepository`.
- **What breaks if wrong:** If `listGranteeApplications` filtered by opportunity instead of `granteeOrganizationId`, every grantee would see every applicant's submission.
- **Current weakness:** `requireApplicationById` (`:46-53`) is unscoped, so every caller must remember to check ownership.

## `src/repositories/awardRepository.ts` (279 lines)

- **What it does:** It creates the award package, replaces budgets, adds subawards, updates status, and checks closeout readiness.
- **What calls it:** Five services: review, award management, reporting, reminder job, and dashboard.
- **What it calls:** `store.ts`, `ids.ts`, `applicationRepository`, and `opportunityRepository`.
- **What breaks if wrong:** Awards without their reporting or compliance children could close with nothing tracked.
- **Likely junior mistake:** Updating the award row without its dependent records.
- **Current weakness:** `assertAwardCloseoutReady` (`:265-279`) ignores closeout tasks, and no code path can make its conditions true for a new award.

## `src/services/grantReviewService.ts` (72 lines)

- **What it does:** It records the decision and creates the award when the decision is AWARD.
- **What calls it:** `src/app/api/grantor/applications/[applicationId]/decision/route.ts`.
- **What it calls:** `applicationRepository`, `awardRepository`, `auditRepository`.
- **What breaks if wrong:** Applications could be decided twice, or awarded with no award record.
- **Current weakness:** There is no "award already exists" check, so the seed's `SUBMITTED`-but-awarded application can be awarded again. The two writes are not atomic (`:44-57`).

## `src/services/awardManagementService.ts` (145 lines)

- **What it does:** Budget replacement, subawards, and the closeout state machine.
- **What calls it:** The budget, subawards, and closeout routes, plus `tests/services/closeout-transition.test.ts`.
- **What it calls:** `awardRepository`, `auditRepository`.
- **What breaks if wrong:** A grant could be closed with open obligations, or its budget could stop matching the award.
- **Current weaknesses:**
  - Budgets and subawards can still be changed on `CLOSED` awards.
  - Subaward totals are unbounded.
  - `COMPLETE` does not require `START` (`:103-127`).

## `src/services/reportingService.ts` (94 lines)

- **What it does:** Report submission by the grantee and approval by the grantor.
- **What calls it:** The reporting-periods and reports routes, plus `GET /api/grantee/awards` (`listGranteeAwardWorkspace`).
- **What it calls:** `reportingRepository`, `awardRepository`, `auditRepository`.
- **What breaks if wrong:** If approval were authorized against the submitter instead of the award's grantor organization, any grantor could approve any report.
- **Current weakness:** There is no reject path. A submitted report can only be approved, so a bad report blocks its period permanently.

## `src/services/dashboardService.ts` (70 lines)

- **What it does:** It builds the portal read models and metrics.
- **What calls it:** Both portal pages, two GET routes, and `tests/services/grantee-data-isolation.test.ts`.
- **What it calls:** Four repositories.
- **What breaks if wrong:** One missing filter shows another organization's data on the main screen.
- **Current weakness:** None for scoping; every list except published opportunities is filtered. It is wasteful, though: the GET routes build a whole dashboard to return one field.

## Exercises

1. **Goal:** Confirm the "what calls it" lists.
   **Check:** Search `src/` and `tests/` for each module's import path, for example `@/repositories/awardRepository`. You should find five services for `awardRepository`.
2. **Goal:** Rank the single-line deletions by blast radius.
   **Check:** Compare deleting `assertCan(context, action)` (`request-context.ts:66`) with deleting the ownership check in `approveAwardReport` (`reportingService.ts:71-76`). The first opens every action to every logged-in user. The second lets any reviewer approve any organization's reports.
