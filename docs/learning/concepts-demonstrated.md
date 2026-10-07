# Concepts Demonstrated

For each concept: where it lives, how it works here, the risk if done badly, where this code falls short, and a **Check**.

## Service layer

**Where to look:** `src/services/grantReviewService.ts` (`decideGrantApplication`, `:21-72`) and `src/services/awardManagementService.ts`.
**How it works:** Services take `(context, input)`. They own ownership checks, status gates, and audit writes. Routes only authenticate, parse, and serialize.
**Risk if wrong:** Rules drift into routes or React components.
**Where it falls short:** Services coordinate several repository writes with no unit of work. An exception partway through leaves earlier writes in place.
**Check:** Count the services that call `addAuditEntry`. Answer: seven. Every service except `dashboardService`. Search for `addAuditEntry` under `src/services/` to confirm.

## Repository pattern over an in-memory store

**Where to look:** `src/repositories/*.ts` and `src/lib/db/store.ts`.
**How it works:** `readStore()` returns the live object, and `mutateStore(cb)` runs a callback on it (`store.ts:17-23`). Repositories add lookups, scoped lists, inserts, and snapshot joins.
**Risk if wrong:** Scattered data access, and scoping bugs.
**Where it falls short:** `readStore()` returns a live reference, so any caller can mutate state without going through `mutateStore`. Snapshot builders do full-array scans per record.
**Check:** Find a repository function that mutates without `mutateStore`. Answer: none in `src/repositories/`. But snapshot objects spread the live arrays' elements, and nothing stops a caller from mutating a returned record directly.

## Validation boundary

**Where to look:** `src/lib/validation/base.ts` plus the four `*-schemas.ts` files.
**How it works:** `parse*Input(unknown)` returns a typed object or throws `ValidationError` (422) with `{ field }` details.
**Risk if wrong:** Invalid finance data enters the workflow.
**Where it falls short:**
- `requireNumber` rejects zero (`base.ts:55`), which breaks `spentAmount: 0`.
- Numeric strings are silently accepted.
- Sums are compared with float `!==`.
- Unknown extra fields pass silently.
**Check:** Find the error status for validation failures and compare it with the other demo apps you know. Answer: 422 (`src/lib/http/api-errors.ts:35-39`).

## Auth and session flow

**Where to look:** `src/lib/auth/session.ts`, `passwords.ts`, `request-context.ts`, `page-context.ts`.
**How it works:** scrypt password check, then an HMAC-signed JSON cookie with an 8-hour expiry. Each request re-verifies the cookie and reloads the user and organization from the store.
**Risk if wrong:** Forged roles, or expired sessions accepted.
**Where it falls short:** A public default secret, no `Secure` flag, logout cannot revoke, and login timing reveals which emails exist.
**Check:** Find where expiry is enforced. Answer: `session.ts:70`, only after the signature check.

## Role-based access control

**Where to look:** `permissionMatrix` (`src/lib/auth/permissions.ts:24-32`).
**How it works:** Action-to-roles map. Routes name an action, and `assertCan` throws 403.
**Risk if wrong:** Roles become UI hints.
**Where it falls short:** The actions are coarse (`application:review` also awards money, and `application:create` also submits). The portal components show every control to every role in the portal.
**Check:** Find a control a reviewer sees but cannot use. Answer: the opportunity creator (`src/components/grantor/grantor-portal.tsx:444`). `opportunity:manage` excludes reviewers.

## Organization-scoped data isolation

**Where to look:** The scoped list functions in each repository, and the ownership checks in services.
**How it works:** Lists filter by organization field. By-id lookups are unscoped, and services compare ownership and throw 404.
**Risk if wrong:** Cross-organization leaks.
**Where it falls short:** Isolation depends on every service remembering its check. There are eight such checks in five services today. `PLATFORM_ADMIN` bypasses all of them.
**Check:** Find where a grantee gets a 404 rather than a 403 for another grantee's application. Answer: `src/services/granteeApplicationService.ts:70-75`.

## Status and state transitions

**Where to look:** `submitGrantApplication`, `decideGrantApplication`, `changeAwardCloseoutState`, `submitAwardReport`, `approveAwardReport`.
**How it works:** Each transition checks the current status, then writes the next one.
**Risk if wrong:** Steps get skipped, or grants close with work outstanding.
**Where it falls short:** Several states are unreachable (see `docs/architecture/domain-model.md`). Closeout `COMPLETE` does not require `START`, and the seeded award cannot ever close.
**Check:** Draw the award state machine from `awardManagementService.ts:103-133` alone, and mark the edge that skips `CLOSEOUT_IN_PROGRESS`.

## Audit logging

**Where to look:** `addAuditEntry` (`src/repositories/auditRepository.ts:20-39`).
**How it works:** An append-only array of `{ actor, org, action, entityType, entityId, detail, createdAt }`. `action` is typed as a 13-value union.
**Risk if wrong:** Nobody can reconstruct who awarded or closed a grant.
**Where it falls short:** Nothing reads it: there is no page or endpoint. The audit write happens after the state change in separate store calls, so a throw between them loses the audit row.
**Check:** Search for `auditEntries` outside `auditRepository.ts` and `seed-data.ts`/`domain.ts`. There are no readers.

## Background job design

**Where to look:** `src/services/reminderJobService.ts:16-50` and `src/app/api/jobs/report-reminders/route.ts`.
**How it works:** A user-triggered endpoint scans the caller's organization's awards for `OPEN` or `LATE` periods and appends notifications.
**Risk if wrong:** Wrong recipients, duplicate reminders, no audit trail.
**Where it falls short:**
- There is no scheduler or service identity, and it only runs when a person clicks.
- There is no de-duplication.
- `LATE` is never assigned, so due dates are not actually evaluated.
**Check:** Find whether `dueDate` is compared with the current time anywhere. Search for `dueDate`. It is written and displayed, but never compared.

## Dashboard aggregation as a service concern

**Where to look:** `src/services/dashboardService.ts`.
**How it works:** One function per portal returns lists and metrics, scoped to `context.organization.id`.
**Risk if wrong:** Pages query repositories directly and duplicate scoping.
**Where it falls short:** The GET API routes reuse whole dashboards to return one field (`src/app/api/grantor/applications/route.ts:22`, `src/app/api/grantee/opportunities/route.ts:22`).

## A Next.js adapter around pure auth

**Where to look:** `src/lib/auth/page-context.ts`.
**How it works:** It is the only `next/headers` import in `src/lib/auth/`. It turns the cookie store into a header string for the pure builder.
**Where it falls short:** It catches **every** error and returns `null` (`:29-31`), which hides real failures such as a missing organization.

## Multi-tenancy deferred by design

**Where to look:** The final section of `docs/architecture/auth-and-permissions.md`, and the owner fields in `src/types/domain.ts`.
**Risk if wrong:** A rushed tenant retrofit would miss the shared application and award records.
**Check:** List every record type that has *two* organization fields. Answer: `ApplicationRecord` and `AwardRecord`.
