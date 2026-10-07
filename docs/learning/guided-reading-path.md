# Guided Reading Path

Twelve stops. Each one ends with a **Check** you can answer with only the file open. Most source files start with a "What this file does / What calls it / What it calls / junior mistake" header, and many contain `⚠️ SENIOR NOTE` comments. Treat both as claims to verify. For example, the note at `src/services/grantReviewService.ts:43` calls the decision and the award "one logical transition", but the code runs two separate store mutations.

## Step 1: `src/types/domain.ts`

**Why read this:** It is the vocabulary of the whole app. There is no schema file, so this *is* the schema.
**What to look for:**
- the status unions (`:21-44`);
- the records, each with explicit owner fields (`grantorOrganizationId`, `granteeOrganizationId`);
- `DatabaseState` (`:222`), the shape of the store;
- the `*Snapshot` types (`:246-265`), records joined with children for the UI.
**What to trace:** Repositories build snapshots (`toSnapshot`, `buildAwardSnapshot`). Services return them.
**What a junior would likely miss:** Several union members are never produced by any code: `CLOSED` opportunities, `WITHDRAWN` applications, `AT_RISK` awards, and `LATE` periods.
**Check:** Count the `AuditAction` values (`:45-58`) and find the one with no `entityType` other than `JOB`. Answer: 13 values. `REMINDER_JOB_RAN` uses `entityType: "JOB"` (`src/services/reminderJobService.ts:42`).

## Step 2: `src/lib/db/seed-data.ts` and `src/lib/db/store.ts`

**Why read this:** The seed is the whole database.
**What to look for:**
- `createUser` hashes passwords when the module is imported (`seed-data.ts:15-25`);
- `demoCredentials` (`:32-58`) is shipped to the login page;
- four organizations, of which two have no users;
- `store.ts:15` clones the seed once per process.
**What to trace:** Every repository imports `readStore` or `mutateStore`. Tests call `resetStore`.
**What a junior would likely miss:** The seed is internally inconsistent. `app_eastside_arts_capacity` is `SUBMITTED` (`:181`) yet already has an award (`:213-214`).
**Check:** Find the user whose organization type does not match their portal. Answer: the platform admin, in `org_grantor_cityarts` (`:71`), who can also act in the grantee portal.

## Step 3: `src/lib/auth/session.ts`

**Why read this:** It is the session mechanism, 84 lines with no library.
**What to look for:** The payload format (`:39-44`), verification order (`:46-71`), and cookie attributes (`:73-80`).
**What to trace:** The login route sets the cookie, and `request-context.ts:41` verifies it.
**What a junior would likely miss:** The cookie is self-contained. Logout only asks the browser to forget it.
**Check:** Find the cookie attribute that is missing for production. Answer: `Secure` (`:75`).

## Step 4: `src/lib/auth/request-context.ts`

**Why read this:** It turns a `Cookie` header into a trusted `{ user, organization }`.
**What to look for:** `parseCookieHeader` (`:23-37`), three distinct 401 causes (`:43-55`), `requireAuthorizedContext` (`:60-68`), and the portal assertions (`:70-80`).
**What to trace:** All 16 protected handlers, in 14 route files. The two auth routes do not call it.
**What a junior would likely miss:** It takes a plain string, not a `Request` or Next.js `cookies()`. That is why tests can call it directly.
**Check:** Explain why `valueParts.join("=")` is needed at `:33-34`. Answer: base64url does not contain `=`, but a cookie value in general can, and splitting on the first `=` keeps the rest intact.

## Step 5: `src/lib/auth/permissions.ts`

**Why read this:** It holds the whole RBAC matrix.
**What to look for:** `permissionMatrix` (`:24-32`), `assertCan` (`:38-43`), and the prefix-based role helpers (`:45-51`).
**What to trace:** Find every route's action string. Search for `requireAuthorizedContext(` under `src/app/api/`.
**What a junior would likely miss:** Some read routes require write-ish actions (`GET /api/grantor/opportunities` requires `opportunity:manage`), and `application:review` also authorizes awarding money.
**Check:** List the actions a `GRANTOR_REVIEWER` holds. Answer: `application:review` and `report:approve`.

## Step 6: `src/lib/validation/base.ts` and `application-schemas.ts`

**Why read this:** Hand-written validation is easy to read and easy to get subtly wrong.
**What to look for:** `requireNumber` accepts numeric strings and rejects `<= 0` (`base.ts:46-60`). The cross-field budget rule is in `application-schemas.ts:54-61`.
**What to trace:** `POST /api/grantee/applications` (`route.ts:36`) and the decision route.
**What a junior would likely miss:** "Positive" excludes zero. That breaks fields where zero is legitimate, such as `spentAmount` in budget allocations (`src/lib/validation/award-schemas.ts:46`).
**Check:** Find what `{ amountRequested: "100", budgetLines: [{ category: "x", amount: 100 }] }` does. Answer: it passes, because `"100"` is coerced by `Number(value)`.

## Step 7: `src/repositories/applicationRepository.ts`

**Why read this:** It shows what a repository does here: lookups, scoped lists, inserts, and snapshot assembly.
**What to look for:** `toSnapshot` (`:22-44`), the two list functions (`:55-68`), and `createApplication` (`:70-111`).
**What to trace:** Callers are `granteeApplicationService`, `grantReviewService`, `dashboardService`, and `awardRepository` (`requireApplicationById`).
**What a junior would likely miss:** `toSnapshot` scans the whole budget-line and document arrays for every application. That is an O(n·m) join, the in-memory equivalent of an N+1 query.
**Check:** Find where `grantorOrganizationId` comes from on a new application. Answer: the opportunity (`:79`, `:84`).

## Step 8: `src/services/granteeApplicationService.ts`

**Why read this:** It holds one clean state transition, DRAFT to SUBMITTED.
**What to look for:** `createGrantApplication` (`:33-64`) and `submitGrantApplication` (`:66-98`).
**What to trace:** The two grantee application routes.
**What a junior would likely miss:** Ownership is checked **before** status, so another organization's caller learns nothing about the record's state (`:70-79`).
**Check:** Name the opportunity fields that `createGrantApplication` ignores. Answer: `opensAt`, `closesAt`, `fundingFloor`, and `fundingCeiling`.

## Step 9: `src/services/grantReviewService.ts`

**Why read this:** This is where an application becomes an award.
**What to look for:** The status gate (`:39-41`), the two writes (`:44-57`), and the audit entry (`:59-66`).
**What to trace:** `recordApplicationDecision` and `createAwardPackage`.
**What a junior would likely miss:** The decision and the award are separate writes. It also does not check whether an award already exists for the application.
**Check:** Find what bounds `awardAmount`. Answer: only `> 0` (`application-schemas.ts:76-79`).

## Step 10: `src/repositories/awardRepository.ts`

**Why read this:** It has the densest persistence logic.
**What to look for:** `createAwardPackage` (`:91-174`), `replaceBudgetAllocations` (`:176-203`), `assertAwardCloseoutReady` (`:265-279`), and the unused `markCloseoutTaskDone` (`:253-263`).
**What to trace:** `grantReviewService`, `awardManagementService`, `reportingService`, `reminderJobService`, `dashboardService`.
**What a junior would likely miss:** Closeout readiness ignores closeout tasks, and no code can satisfy compliance or open future periods, so closeout can never complete.
**Check:** Find the line that would make Q2 reportable if anything changed it. Answer: `status: quarter === 1 ? "OPEN" : "UPCOMING"` (`:132`). Nothing later changes it.

## Step 11: `src/services/reportingService.ts` and `src/repositories/reportingRepository.ts`

**Why read this:** A child record (the report) and its parent (the period) must move together.
**What to look for:** Authorization on the **award's** organization (`reportingService.ts:35-40`, `:71-76`). In the repository, every lookup comes before any mutation (`reportingRepository.ts:55-63`, `:69-87`).
**What to trace:** The two report routes.
**What a junior would likely miss:** Inside `mutateStore`, a throw after a mutation leaves the mutation in place.
**Check:** Confirm that `approveReport` cannot leave a half-approved report. Answer: both `NotFoundError` throws (`:71-73`, `:76-78`) come before the first assignment at `:80`.

## Step 12: `src/services/dashboardService.ts`

**Why read this:** It builds both portals' read models.
**What to look for:** `getGrantorDashboard` (`:25-47`) and `getGranteeDashboard` (`:49-70`). Every list is filtered by `context.organization.id`, except `listPublishedOpportunities`.
**What to trace:** `src/app/grantor/page.tsx:28`, `src/app/grantee/page.tsx`, and two GET routes that reuse dashboards.
**What a junior would likely miss:** `GET /api/grantor/applications` builds the **whole** grantor dashboard just to return `.applications` (`src/app/api/grantor/applications/route.ts:22`).
**Check:** Find the metric that counts periods the grantee cannot act on. Answer: grantor `pendingReports` includes `SUBMITTED` and `LATE` (`:42-44`). The grantee `openReportingPeriods` counts only `OPEN` (`:65-67`).
