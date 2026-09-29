# Architecture Summary

FluxGrant is a learning-first grant lifecycle platform with two server-rendered portals: grantor pages under `src/app/grantor/page.tsx` and grantee pages under `src/app/grantee/page.tsx`. Both pages load a `RequestContext` first, then call `getGrantorDashboard()` or `getGranteeDashboard()` in `src/services/dashboardService.ts`, and finally render thin client components that call REST routes for mutations.

The top-level folders map to explicit architectural layers:

- `src/app`: Next.js entry points. Examples: `src/app/api/grantee/applications/route.ts` handles HTTP, `src/app/grantor/page.tsx` performs server-side portal loading.
- `src/components`: UI-only rendering and form state. Examples: `src/components/grantor/grantor-portal.tsx` and `src/components/grantee/grantee-portal.tsx`.
- `src/hooks`: Thin client helpers for API calls. `src/hooks/use-api-mutation.ts` centralizes mutation fetch + refresh behavior.
- `src/lib/auth`: Session signing and auth context. `src/lib/auth/session.ts` signs cookies, `src/lib/auth/request-context.ts` authenticates and authorizes requests, and `src/lib/auth/page-context.ts` bridges Next cookies into that pure auth layer.
- `src/lib/http`: HTTP-friendly error and response handling. `src/lib/http/api-errors.ts` defines structured failures and `src/lib/http/route-helpers.ts` maps them to JSON responses.
- `src/lib/validation`: Request-shape validation. `src/lib/validation/application-schemas.ts` and `src/lib/validation/award-schemas.ts` are the validation boundary before services run.
- `src/repositories`: Persistence boundary. `src/repositories/opportunityRepository.ts`, `src/repositories/applicationRepository.ts`, `src/repositories/awardRepository.ts`, and `src/repositories/reportingRepository.ts` isolate reads and writes against `src/lib/db/store.ts`.
- `src/services`: Business logic. `src/services/grantReviewService.ts` owns application decisions, `src/services/awardManagementService.ts` owns budget/subaward/closeout rules, and `src/services/reportingService.ts` owns report submission and approval.
- `src/types`: Shared domain records and snapshots in `src/types/domain.ts`.
- `tests`: Focused tests at the boundary and service layers, such as `tests/routes/grantor-opportunity-route.test.ts` and `tests/services/closeout-transition.test.ts`.

This build intentionally does not install Prisma, PostgreSQL, Zod, or React Query because the project was requested as a no-new-installs learning artifact. The architecture is still shaped so those tools could replace the in-memory store and handwritten validators later without collapsing the service/repository boundary.
