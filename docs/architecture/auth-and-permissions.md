# Auth And Permissions

Session cookies are signed in `src/lib/auth/session.ts` by `createSessionCookieValue()` and verified by `verifySessionCookieValue()`. The Next-specific page bridge is `src/lib/auth/page-context.ts`, where `getPageRequestContext()` reads cookies through `next/headers` and passes them into `getRequestContextFromCookieHeader()` from `src/lib/auth/request-context.ts`.

API routes authenticate through `src/lib/auth/request-context.ts` - `requireAuthorizedContext(cookieHeader, action)`. That function first builds a `RequestContext`, then calls `assertCan()` in `src/lib/auth/permissions.ts`. If there is no valid session, `AuthenticationError` from `src/lib/http/api-errors.ts` is thrown with status `401`. If the role does not have the named action, `AuthorizationError` is thrown with status `403`.

Role rules live in one place: `src/lib/auth/permissions.ts` - `permissionMatrix`. That file maps actions like `opportunity:manage`, `application:review`, `award:manage`, and `report:submit` to roles such as `GRANTOR_ADMIN`, `GRANTOR_REVIEWER`, `GRANTEE_ADMIN`, and `GRANTEE_MANAGER`. Route handlers never hard-code roles directly; they call `requireAuthorizedContext()` with an action name.

Portal access is separate from action access. The grantor page in `src/app/grantor/page.tsx` calls `assertGrantorPortalAccess()` from `src/lib/auth/request-context.ts` after loading the page context. The grantee page in `src/app/grantee/page.tsx` calls `assertGranteePortalAccess()` the same way. This keeps the UI boundary explicit before the dashboards render.

Authorization is also rechecked at the service layer when resource ownership matters. Example: `src/services/grantorOpportunityService.ts` - `publishGrantOpportunity()` verifies the opportunity belongs to the current grantor organization before checking status. Example: `src/services/granteeApplicationService.ts` - `submitGrantApplication()` verifies `application.granteeOrganizationId === context.organization.id` before allowing submission. Example: `src/services/reportingService.ts` - `approveAwardReport()` authorizes against `award.grantorOrganizationId`, not the report submitter.

Data isolation is explicit but not multi-tenant in the SaaS `tenantId` sense. This version uses organization ownership fields such as `grantorOrganizationId` and `granteeOrganizationId` in `src/types/domain.ts`, and repositories filter on those fields. Example: `src/repositories/opportunityRepository.ts` - `listGrantorOpportunities()` scopes by `grantorOrganizationId`. Example: `src/repositories/applicationRepository.ts` - `listGranteeApplications()` scopes by `granteeOrganizationId`. Example: `src/repositories/awardRepository.ts` - `listGrantorAwards()` and `listGranteeAwards()` split the same record set into portal-specific views.

What would change to add multi-tenancy later is documented by the current seams:

- `src/types/domain.ts` would need first-class tenant membership records instead of single-organization users.
- `src/lib/auth/request-context.ts` would need an active tenant selection, not just the user's home organization.
- `src/repositories/*Repository.ts` would need tenant scoping parameters on every org-owned query, likely replacing direct organization fields with tenant-aware ownership rules.
- Cross-organization records like `ApplicationRecord` and `AwardRecord` would need a deliberate access model so the grantor and grantee sides can both read them without accidental tenant leakage.
