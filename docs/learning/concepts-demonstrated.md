# Concepts Demonstrated

## Service layer
Where to look: `src/services/grantReviewService.ts` - `decideGrantApplication()` applies the review transition and decides whether to create an award.
Also see: `src/services/awardManagementService.ts` for post-award workflows.
Risk if wrong: Business rules drift into routes or React components, making state changes inconsistent and hard to review.

## Repository pattern
Where to look: `src/repositories/applicationRepository.ts` - `createApplication()` and `listGranteeApplications()` isolate read/write behavior.
Also see: `src/repositories/awardRepository.ts` for a heavier repository with dependent child records.
Risk if wrong: Data access becomes scattered across services and pages, which makes scoping bugs much easier to introduce.

## Validation boundary
Where to look: `src/lib/validation/application-schemas.ts` - `parseCreateApplicationInput()` validates required fields and cross-field budget totals.
Also see: `src/lib/validation/opportunity-schemas.ts` for date and funding-range validation.
Risk if wrong: Invalid workflow state enters persistence and later services have to guess which records are trustworthy.

## Auth/session flow
Where to look: `src/lib/auth/session.ts` - `createSessionCookieValue()` and `verifySessionCookieValue()` sign and verify the session.
Also see: `src/app/api/auth/login/route.ts` for the login entry point and `src/lib/auth/page-context.ts` for page-side cookie loading.
Risk if wrong: Session tampering or expired-cookie acceptance undermines every authorization decision downstream.

## Role-based access control
Where to look: `src/lib/auth/permissions.ts` - `permissionMatrix` and `assertCan()`.
Also see: `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` for where RBAC is enforced before routes reach services.
Risk if wrong: Roles become UI suggestions instead of server guarantees.

## Organization-scoped data isolation
Where to look: `src/repositories/applicationRepository.ts` - `listGranteeApplications()` scopes by `granteeOrganizationId`.
Also see: `src/repositories/opportunityRepository.ts` - `listGrantorOpportunities()` and `src/repositories/awardRepository.ts` - `listGrantorAwards()` / `listGranteeAwards()`.
Risk if wrong: One organization's draft applications, opportunities, or awards can leak into another organization's portal.

## Status and state transitions
Where to look: `src/services/granteeApplicationService.ts` - `submitGrantApplication()` moves `DRAFT` to `SUBMITTED`.
Also see: `src/services/awardManagementService.ts` - `changeAwardCloseoutState()` and `src/services/reportingService.ts` - `approveAwardReport()`.
Risk if wrong: Users can skip mandatory workflow steps or close grants while work is still outstanding.

## Audit logging
Where to look: `src/repositories/auditRepository.ts` - `addAuditEntry()`.
Also see: `src/services/authService.ts`, `src/services/grantorOpportunityService.ts`, and `src/services/reportingService.ts` for where audit events are recorded.
Risk if wrong: Operators lose the ability to reconstruct who changed a sensitive grant record and when.

## Background job design
Where to look: `src/services/reminderJobService.ts` - `runReportingReminderJob()` simulates a scheduled reporting reminder scan.
Also see: `src/app/api/jobs/report-reminders/route.ts` for the internal job endpoint.
Risk if wrong: Internal jobs bypass auth, notify the wrong organization, or duplicate reminders without any audit trail.

## Dashboard aggregation as a service concern
Where to look: `src/services/dashboardService.ts` - `getGrantorDashboard()` and `getGranteeDashboard()`.
Also see: `src/app/grantor/page.tsx` and `src/app/grantee/page.tsx`.
Risk if wrong: Pages start querying repositories directly and scoping/metric logic gets duplicated in presentation files.

## Next-specific adapter around pure auth
Where to look: `src/lib/auth/page-context.ts` - `getPageRequestContext()` bridges `next/headers` into the pure auth helpers.
Also see: `src/lib/auth/request-context.ts`.
Risk if wrong: Core auth becomes tightly coupled to framework APIs and becomes much harder to test.

## Multi-tenancy deferred by design
Where to look: `docs/architecture/auth-and-permissions.md` - the final section describing what would change to add tenant scoping.
Also see: `src/types/domain.ts` for the current explicit organization ownership fields.
Risk if wrong: A rushed tenant retrofit would miss shared records like applications and awards, causing partial isolation.
