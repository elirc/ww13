# Build Journal

This journal records the build stages, the major decisions, and the PR slices. The "Review notes" were added later. They compare each decision with what the code actually does and are based only on reading this repository.

## Stage 1: Project frame and decisions

- **Built:** The architecture outline and constraints.
- **Decisions:**
  - Keep Next.js, React, TypeScript, and Tailwind.
  - Use explicit REST routes.
  - Skip formal multi-tenancy in v1.
  - No new installs.
- **Why:** The goal is backend-oriented code reading, so clear boundaries mattered more than a full runtime stack.
- **Review notes:** The no-install constraint explains the in-memory store and the hand-written validation. It also left the test runner (`tsx`) undeclared in `package.json`. The original README stated that `next` was not fully installed in the build workspace. That is a fact about one machine, not the repo, so it has been removed.

## Stage 2: Domain model and in-memory persistence

- **Built:** `src/types/domain.ts`, `src/lib/db/seed-data.ts`, `src/lib/db/store.ts`.
- **Decision:** Model both sides of each grant explicitly with `grantorOrganizationId` and `granteeOrganizationId`.
- **Why:** Cross-organization records stay readable without pretending they belong to one tenant.
- **Review notes:**
  - The ownership modeling holds up. Every list is scoped.
  - The status unions were designed ahead of the code. `CLOSED`, `WITHDRAWN`, `AT_RISK`, `LATE`, `OVERDUE`, and closeout-task `DONE` are never produced.
  - The seed has one inconsistency that matters: an application in `SUBMITTED` that already has an award.

## Stage 3: Auth, permissions, and HTTP boundary

- **Built:** `session.ts`, `passwords.ts`, `request-context.ts`, `page-context.ts`, `permissions.ts`, `api-errors.ts`, `route-helpers.ts`.
- **Decision:** Signed cookie sessions with Node `crypto`, and RBAC centralized around action names.
- **Why:** The trust boundary stays explicit and easy to trace.
- **Review notes:** This layer is the strongest part of the codebase:
  - scrypt passwords;
  - HMAC verified before parse, with `timingSafeEqual`;
  - an 8-hour expiry inside the signed payload;
  - one framework-specific adapter (`page-context.ts`);
  - consistent error envelopes.

  The gaps are a public default secret, no revocation, and coarse actions.

## Stage 4: Validation, repositories, and services

- **Built:** `src/lib/validation/*.ts`, `src/repositories/*.ts`, `src/services/*.ts`.
- **Decision:** All transitions live in services. Repositories stay narrow: data access plus snapshot assembly.
- **Why:** That is the backend product-engineering pattern the project teaches.
- **Review notes:**
  - Repositories also contain business rules: `assertAwardCloseoutReady` and `createAwardPackage`'s choice of default compliance items.
  - Ownership checks live in services because by-id lookups are unscoped.
  - Multi-write operations are not atomic, which matters once the store becomes a database.

## Stage 5: Portal UI and route handlers

- **Built:** 16 route files, the two portal pages, and the two portal components.
- **Decision:** Server-rendered pages, thin client components, mutations through REST, and `router.refresh()` afterwards.
- **Why:** Request flows stay visible, and business logic stays out of React.
- **Review notes:** The components do no role-based hiding inside a portal, so reviewers see controls they cannot use. Action buttons depend only on record status, which is why the seed's inconsistent application shows an Award button.

## Stage 6: Tests and learning docs

- **Built:** Four tests and the docs.
- **Decision:** Target boundary and transition risks rather than exhaustive coverage.
- **Review notes:**
  - The tests exercise real code with no mocks, which is good.
  - The closeout test only checks the rejection branch, and no code path can reach the success branch.
  - The "route" test never calls a route.

---

## Major decisions

### Decision 1: Persistence boundary shape

**Why this matters:** It decides whether a later Prisma or PostgreSQL migration is a swap or a rewrite.

**Options considered:**
- Component state plus server actions: fast, but almost no reusable boundary.
- Services mutating the store directly: fewer files, but logic and data access tangle.
- Repositories behind services: explicit boundaries, at the cost of more files.

**Choice:** Repositories behind services.

**Junior, mid, and senior views:**
- A junior engineer sees "more files than necessary".
- A mid-level engineer sees "an easier mutation path".
- A senior engineer sees that the *shape* would survive a migration, but the *semantics* would not. Synchronous in-memory writes behave like transactions by accident, and a database port must add explicit transactions around `decideGrantApplication`, `submitReport`, and `approveReport`.

### Decision 2: Multi-tenancy versus explicit organization ownership

**Options considered:**
- Full `tenantId`: a common pattern, but awkward for records shared between a grantor and a grantee.
- No scoping: unsafe.
- Explicit grantor and grantee ownership: readable.

**Choice:** Explicit ownership.

**Review notes:** It holds up for lists. For by-id access it depends on eight hand-written service checks. `PLATFORM_ADMIN` bypasses all of them and has a home organization that does not match its grantee-side actions.

### Decision 3: Auth approach

**Options considered:**
- A client-only persona switcher, which teaches the wrong lesson.
- An external auth library, which needs installs.
- A custom signed cookie.

**Choice:** A custom signed cookie.

**Review notes:** It was implemented carefully. Production would still need a mandatory secret, a `Secure` cookie, server-side revocation, and login rate limiting.

### Decision 4: REST versus server actions

**Choice:** REST route handlers, chosen for a visible request lifecycle.

**Review notes:** It is consistent: every handler is `handleRoute`, then `requireAuthorizedContext`, then parse, then service, then `jsonOk`. Two GET routes build a whole dashboard to return one list.

---

## PR Slices

### Slice 1: Domain and persistence skeleton

- **Files:** `src/types/domain.ts`, `src/lib/db/seed-data.ts`, `src/lib/db/store.ts`.
- **Reviewer focus:** The ownership fields support both portals, and the seed relationships are coherent.
- **Strong reviewer catch:** The seed's `app_eastside_arts_capacity` is `SUBMITTED` but awarded. Ask why status unions include values no code writes.

### Slice 2: Auth and route boundary

- **Files:** `session.ts`, `request-context.ts`, `permissions.ts`, `api-errors.ts`, `route-helpers.ts`.
- **Reviewer focus:** The signature is checked before parse, no route can skip `requireAuthorizedContext`, and the matrix is complete.
- **Strong reviewer catch:** `application:review` authorizes monetary awards, and the default secret is public.

### Slice 3: Workflow services and repositories

- **Files:** `applicationRepository.ts`, `awardRepository.ts`, `reportingRepository.ts`, and the review, award-management, and reporting services.
- **Reviewer focus:** The decision and the award cannot partially succeed, closeout readiness is coherent, and report approval is authorized against the award's grantor.
- **Strong reviewer catch:**
  - The decision and the award are two writes.
  - No duplicate-award guard.
  - Closeout is unreachable.
  - The repository must validate before it mutates. `reportingRepository.ts` now does this (lookups at `:56-59` and `:70-78` precede the writes), and the runtime lab pins it.

### Slice 4: Portals and REST routes

- **Files:** Route files, both portal components, `use-api-mutation.ts`.
- **Reviewer focus:** The handler order is auth, then validation, then service, then response.
- **Strong reviewer catch:** Components render controls for roles the server rejects. `run()` resolves before the request completes, so `await run(...)` does not wait.

### Slice 5: Tests and learning docs

- **Files:** `tests/**`, `docs/**`.
- **Reviewer focus:** Each test maps to a real failure mode.
- **Strong reviewer catch:** The closeout test cannot distinguish a correct guard from an always-throwing one.

---

## Senior review summary (ranked)

1. **Closeout can never complete.** Nothing opens `UPCOMING` periods or satisfies compliance requirements (`src/repositories/awardRepository.ts:124-149`, `:265-279`). The terminal state of the main workflow is unreachable.
2. **Duplicate awards.** `decideGrantApplication` does not check for an existing award, and the seed already has an awarded application in `SUBMITTED` (`src/lib/db/seed-data.ts:181`, `:213-214`).
3. **Budgets for new awards cannot be saved.** `spentAmount: 0` is rejected by `requireNumber` (`src/lib/validation/base.ts:55`).
4. **Non-atomic multi-writes** in `decideGrantApplication` (`src/services/grantReviewService.ts:44-66`), and no rollback in `mutateStore` (`src/lib/db/store.ts:21-23`). Correctness depends on every repository validating before it mutates, which `reportingRepository.ts` does and `decideGrantApplication`'s two-call sequence cannot.
5. **Coarse permissions.** Reviewers can award any amount. Grantee managers can submit applications.
6. **Session hardening:** a default secret, no `Secure` flag, no revocation, and login timing reveals which emails exist.
