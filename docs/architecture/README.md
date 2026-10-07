# Architecture Summary

FluxGrant has two server-rendered portals: grantor (`src/app/grantor/page.tsx`) and grantee (`src/app/grantee/page.tsx`). Each page loads a `RequestContext` through `getPageRequestContext()`, asserts portal access, builds a dashboard with `src/services/dashboardService.ts`, and renders one large client component. All mutations go from that component to REST routes through `useApiMutation().run()` (`src/hooks/use-api-mutation.ts:28-57`). After a successful mutation the hook calls `router.refresh()` (`:51-55`), which re-runs the server page.

The request path for every mutation is:

```
route (handleRoute) -> requireAuthorizedContext(cookie, action) -> parse*Input(body)
  -> service (ownership + status checks) -> repository (mutateStore) -> addAuditEntry -> jsonOk
```

## Layers

- **`src/app/api/`** has 16 route files. Each handler is wrapped in `handleRoute()` (`src/lib/http/route-helpers.ts:50-58`), so success is `{ ok: true, data }` and failure is `{ ok: false, error: { code, message, details } }` (`:16-28`). Handlers call `requireAuthorizedContext()` **first**, then parse the body.
- **`src/lib/auth/`**:
  - `session.ts`: cookie sign and verify;
  - `passwords.ts`: scrypt;
  - `permissions.ts`: the action matrix and portal-role helpers;
  - `request-context.ts`: cookie header to `RequestContext`, plus authorization;
  - `page-context.ts`: the only module that imports `next/headers` (`:12`), so the rest of auth stays framework-free and testable.
- **`src/lib/http/`**: `api-errors.ts` defines `ApiError(statusCode, message, code, details)` and five subclasses: 401, 403, 422, 409, 404 (`:23-51`). Validation failures are **422**, not 400.
- **`src/lib/validation/`**: hand-written parsers. `base.ts` provides `ensureObject`, `requireString`, `requireNumber` (which accepts numeric strings and rejects any value `<= 0`, `:46-60`), `requireDateString`, `requireArray` (non-empty), and `requireEnum`.
- **`src/lib/db/`**: `store.ts` holds one mutable `runtimeStore` with `readStore()`, `mutateStore(cb)`, and `resetStore()` (`:15-27`). `mutateStore` just calls the callback on the live object. There is no copy-on-write and no rollback.
- **`src/repositories/`**: `opportunityRepository`, `applicationRepository`, `awardRepository`, `reportingRepository`, `auditRepository` (audit entries **and** notifications), `userRepository`. Repositories also build **snapshots**: records joined with related records (`toSnapshot` in `applicationRepository.ts:22-44`, `buildAwardSnapshot` in `awardRepository.ts:27-66`).
- **`src/services/`**: `authService`, `grantorOpportunityService`, `granteeApplicationService`, `grantReviewService`, `awardManagementService`, `reportingService`, `reminderJobService`, `dashboardService`.
- **`src/types/domain.ts`**: all record interfaces, status unions, `DatabaseState` (`:222`), `RequestContext` (`:241-244`), and snapshot types (`:246-265`).

## Walkthrough: awarding an application

1. The Award button (`src/components/grantor/grantor-portal.tsx:541-557`) is rendered for applications in `SUBMITTED` or `UNDER_REVIEW`. It posts `{ decision: "AWARD", notes, awardAmount: application.amountRequested }`.
2. `src/app/api/grantor/applications/[applicationId]/decision/route.ts:21-28`: `requireAuthorizedContext(cookie, "application:review")`, then `parseDecideApplicationInput` (`src/lib/validation/application-schemas.ts:72-86`), then `decideGrantApplication`.
3. `decideGrantApplication()` (`src/services/grantReviewService.ts:21-72`):
   - checks ownership (`application.grantorOrganizationId`, `:32-37`) and returns 404 for other organizations;
   - checks status (`:39-41`);
   - runs `recordApplicationDecision` (`src/repositories/applicationRepository.ts:127-146`), then `createAwardPackage` (`src/repositories/awardRepository.ts:91-174`), then `addAuditEntry("APPLICATION_DECIDED")`.
4. `createAwardPackage` inserts an `ACTIVE` award plus:
   - budget allocations copied from the application's budget lines, with `spentAmount: 0`;
   - four quarterly reporting periods (Q1 `OPEN`, Q2-Q4 `UPCOMING`, `:124-133`);
   - two `PENDING` compliance requirements (`:134-149`);
   - two `PENDING` closeout tasks (`:150-163`).
5. `jsonOk({ application, award })`. The client refreshes the page.

The two writes in step 3 are separate `mutateStore` calls. The `SENIOR NOTE` at `grantReviewService.ts:43` says they are "one logical transition", but nothing makes them atomic. If `createAwardPackage` threw (for example on a missing opportunity), the application would stay `AWARDED` with no award. The code relies on the in-memory store being synchronous and single-threaded, which is only true inside one Node process.

## Why the layers matter, and where they leak

- **The route-to-service boundary is consistent.** Every protected handler starts with `requireAuthorizedContext`, so routes never hard-code role strings.
- **Ownership is enforced in services, not repositories.** Repositories like `requireApplicationById` look up by id with **no** organization filter (`applicationRepository.ts:46-53`). Each service compares `grantorOrganizationId` or `granteeOrganizationId` itself. There are eight such checks in five services. Forgetting one in a new service would leak data.
- **`PLATFORM_ADMIN` bypasses every ownership check** (`context.user.role !== "PLATFORM_ADMIN" && ...`), and `isGrantorRole` and `isGranteeRole` both return true for it (`src/lib/auth/permissions.ts:45-51`). Its organization is City Arts Council, so anything it creates as a "grantee" is recorded under a grantor organization.
- **The persistence boundary is replaceable in shape but not in semantics.** Swapping the store for a database would need real transactions everywhere the code currently relies on "synchronous means atomic".

## Exercises

1. **Goal:** Confirm that only one module touches Next.js request APIs in the auth layer.
   **Check:** Search `src/lib/` for `next/`. Only `src/lib/auth/page-context.ts:12` (`next/headers`) and `src/lib/http/route-helpers.ts:12` (`NextResponse`) match. `request-context.ts` takes a raw `cookieHeader: string | null` (`:39`, `:60-63`).
2. **Goal:** Find every repository lookup that has no organization filter.
   **Check:** `requireApplicationById`, `requireAwardById`, `requireOpportunityById`, `requireReportById`, and `requireReportingPeriodById`. For each, find the service line that performs the ownership comparison afterwards.
3. **Goal:** Explain why tests can run without Next.js.
   **Check:** `tests/helpers/test-context.ts` builds cookies with `createSessionCookieValue` and contexts with the repositories. None of the four tests imports `next/*`, and `resetStore()` (`store.ts:25-27`) restores seed state before each one.
