# Build Journal

## Stage 1 - Project frame and decisions
Built: The initial architecture outline, stack direction, and project constraints.
Decisions made: Keep Next.js + React + TypeScript + Tailwind; use explicit REST routes; skip formal multi-tenancy in v1; keep the build dependency-light because no new installs were requested.
Why: The learning goal is backend-oriented code reading, so clear boundaries mattered more than provisioning a full runtime stack.

## Stage 2 - Domain model and in-memory persistence
Built: `src/types/domain.ts`, `src/lib/db/seed-data.ts`, and `src/lib/db/store.ts`.
Decisions made: Model grantor- and grantee-owned relationships explicitly with `grantorOrganizationId` and `granteeOrganizationId`.
Why: That keeps cross-organization records readable without pretending they naturally fit one `tenantId`.

## Stage 3 - Auth, permissions, and HTTP boundary
Built: `src/lib/auth/session.ts`, `src/lib/auth/request-context.ts`, `src/lib/auth/page-context.ts`, `src/lib/auth/permissions.ts`, `src/lib/http/api-errors.ts`, and `src/lib/http/route-helpers.ts`.
Decisions made: Use signed cookie sessions with Node crypto and centralize RBAC around action names.
Why: It keeps the trust boundary explicit and easy to trace from route to service.

## Stage 4 - Validation, repositories, and services
Built: `src/lib/validation/*.ts`, `src/repositories/*.ts`, and `src/services/*.ts`.
Decisions made: Put all workflow transitions in services and keep repositories narrowly focused on data access plus snapshot assembly.
Why: This is the core "backend product engineering" teaching pattern the project is supposed to demonstrate.

## Stage 5 - Portal UI and route handlers
Built: `src/app/api/**`, `src/app/grantor/page.tsx`, `src/app/grantee/page.tsx`, `src/components/grantor/grantor-portal.tsx`, and `src/components/grantee/grantee-portal.tsx`.
Decisions made: Keep pages server-rendered, keep client components thin, and drive mutations through REST.
Why: That makes request flows visible and keeps business logic out of React components.

## Stage 6 - Tests and learning docs
Built: `tests/**/*.test.ts` and all files under `docs/architecture` and `docs/learning`.
Decisions made: Focus tests on boundary and state-transition risks instead of trying to exhaustively test every path.
Why: The project is for learning architecture, so the tests target the classes of failure stronger reviewers worry about first.

## Major Decisions

### Decision 1 - Persistence boundary shape
Why this matters: Persistence shape determines whether the app can later adopt Prisma/PostgreSQL cleanly or whether data access leaks everywhere.
Options considered:
- Direct component state and server actions. Pros: fast to demo. Cons: terrible backend teaching value and almost no reusable boundary.
- Services mutating the store directly. Pros: fewer files. Cons: business logic and data access tangle quickly.
- Repositories behind services. Pros: explicit boundaries, easier docs, easier future Prisma swap. Cons: more upfront files.
Choice: Repositories behind services.
Why chosen over alternatives: This project is explicitly about learning backend-oriented product engineering, and this pattern makes the request path reviewable.
What junior/mid/senior engineers notice differently:
- Junior: "There are more files than necessary."
- Mid: "The mutation path is easier to trace."
- Senior: "This keeps the eventual database migration from becoming a rewrite."

### Decision 2 - Multi-tenancy or explicit organization ownership
Why this matters: The grant domain naturally crosses organizations, especially at the application and award layers.
Options considered:
- Full `tenantId` multi-tenancy everywhere. Pros: common SaaS pattern. Cons: awkward for shared grantor/grantee records in a learning build.
- No ownership scoping at all. Pros: simplest code. Cons: unrealistic and unsafe.
- Explicit grantor/grantee organization ownership in v1. Pros: readable domain, clear scoping, honest about shared records. Cons: tenant retrofit later still needs work.
Choice: Explicit organization ownership in v1.
Why chosen over alternatives: It keeps the cross-organization workflow legible without pretending the shared data model is simpler than it is.
What junior/mid/senior engineers notice differently:
- Junior: "It works without a separate tenant abstraction."
- Mid: "The ownership fields are doing real access-control work."
- Senior: "This avoids a fake tenant model that would be expensive to unwind later."

### Decision 3 - Auth approach
Why this matters: Auth controls the trust boundary for every protected route.
Options considered:
- Client-only mock persona switcher. Pros: quick demo. Cons: teaches the wrong lesson.
- Full external auth library. Pros: production-friendly in a real deployment. Cons: would dominate the learning build and required installs were intentionally avoided.
- Custom signed cookie session with Node crypto. Pros: explicit, teachable, dependency-light. Cons: narrower feature set.
Choice: Custom signed cookie session.
Why chosen over alternatives: It keeps the auth chain visible in code and works under the no-new-installs constraint.
What junior/mid/senior engineers notice differently:
- Junior: "This is enough to understand sessions."
- Mid: "The important part is where verification happens, not which library does it."
- Senior: "The trust boundary is explicit and testable."

### Decision 4 - REST routes versus server actions
Why this matters: The user asked for a product that teaches how requests move through a backend-oriented web app.
Options considered:
- Server actions everywhere. Pros: compact. Cons: hides the API boundary this project is meant to teach.
- tRPC. Pros: end-to-end typing. Cons: would add dependency and abstraction weight.
- REST route handlers. Pros: explicit lifecycle, easy docs, familiar enterprise shape. Cons: more boilerplate.
Choice: REST route handlers.
Why chosen over alternatives: The request path is visible from client action to route to validation to service to repository.
What junior/mid/senior engineers notice differently:
- Junior: "There is more ceremony."
- Mid: "The route contract is very readable."
- Senior: "This makes auth, validation, and observability boundaries easier to inspect."

## PR Slices

### Slice 1 - Domain and persistence skeleton
Purpose: Establish the shared records, seeded relationships, and mutable store.
Files with novel logic: `src/types/domain.ts`, `src/lib/db/seed-data.ts`, `src/lib/db/store.ts`.
Reviewer focus:
- `src/types/domain.ts` near the record/snapshot definitions: verify the ownership fields support both grantor and grantee workflows.
- `src/lib/db/seed-data.ts` near the seeded applications and awards: verify the sample relationships are coherent.
Strong reviewer catch: A junior reviewer might approve seed data that never exercises cross-organization visibility, making later authorization bugs invisible.

### Slice 2 - Auth and route boundary
Purpose: Add signed sessions, centralized RBAC, and structured API errors.
Files with novel logic: `src/lib/auth/session.ts`, `src/lib/auth/request-context.ts`, `src/lib/auth/permissions.ts`, `src/lib/http/api-errors.ts`, `src/lib/http/route-helpers.ts`.
Reviewer focus:
- `src/lib/auth/session.ts` around `verifySessionCookieValue()`: verify signature checks happen before payload trust.
- `src/lib/auth/request-context.ts` around `requireAuthorizedContext()`: verify routes cannot skip the auth + RBAC boundary accidentally.
- `src/lib/auth/permissions.ts` near `permissionMatrix`: verify role/action naming is complete and consistent.
Strong reviewer catch: A junior reviewer might approve direct role checks inside routes even though they undermine centralized RBAC reviewability.

### Slice 3 - Workflow services and repositories
Purpose: Implement opportunities, applications, awards, reports, and closeout transitions.
Files with novel logic: `src/repositories/applicationRepository.ts`, `src/repositories/awardRepository.ts`, `src/services/granteeApplicationService.ts`, `src/services/grantReviewService.ts`, `src/services/awardManagementService.ts`, `src/services/reportingService.ts`.
Reviewer focus:
- `src/services/grantReviewService.ts` around `decideGrantApplication()`: verify the award path cannot partially succeed.
- `src/repositories/awardRepository.ts` around `createAwardPackage()` and `assertAwardCloseoutReady()`: verify dependent records and closeout readiness rules are coherent.
- `src/services/reportingService.ts` around `approveAwardReport()`: verify authorization is checked against the grantor side of the award.
Strong reviewer catch: A junior reviewer might approve status updates that do not also update the parent workflow record.

### Slice 4 - Portals and REST routes
Purpose: Connect the server architecture to the grantor and grantee UI surfaces.
Files with novel logic: `src/app/api/grantor/opportunities/route.ts`, `src/app/api/grantee/applications/route.ts`, `src/components/grantor/grantor-portal.tsx`, `src/components/grantee/grantee-portal.tsx`, `src/hooks/use-api-mutation.ts`.
Reviewer focus:
- Route files at the top of each handler: verify the order is auth, validation, service call, response.
- `src/components/grantor/grantor-portal.tsx` and `src/components/grantee/grantee-portal.tsx` around action handlers: verify they only call APIs and do not encode workflow rules locally.
Strong reviewer catch: A junior reviewer might approve a component that hides or simulates a workflow rule client-side instead of enforcing it server-side.

### Slice 5 - Tests and learning docs
Purpose: Lock in the riskiest behaviors and document how to read the codebase.
Files with novel logic: `tests/routes/grantor-opportunity-route.test.ts`, `tests/services/closeout-transition.test.ts`, `tests/services/grantee-data-isolation.test.ts`, `tests/validation/application-schema.test.ts`, all files in `docs/architecture`, all files in `docs/learning`.
Reviewer focus:
- Tests: verify each one corresponds to a real production failure mode.
- `docs/learning/flow-traces.md`: verify the named flows match the code exactly.
- `docs/architecture/request-lifecycle.md`: verify the rejection path references the real auth and error files.
Strong reviewer catch: A junior reviewer might approve docs that describe the intended architecture instead of the actual function-call path in the code.
