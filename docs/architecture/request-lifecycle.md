# Request Lifecycle

Request: Grantor creates a draft opportunity
1. `src/app/api/grantor/opportunities/route.ts` - `POST()` receives JSON and calls `requireAuthorizedContext()` with `opportunity:manage`.
2. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` verifies the signed cookie and checks RBAC through `assertCan()`.
3. `src/lib/validation/opportunity-schemas.ts` - `parseCreateOpportunityInput()` validates the payload and enforces date + funding cross-field rules.
4. `src/services/grantorOpportunityService.ts` - `createGrantOpportunity()` confirms the selected program belongs to the acting grantor organization.
5. `src/repositories/opportunityRepository.ts` - `createOpportunity()` inserts the draft record into `src/lib/db/store.ts`.
6. `src/repositories/auditRepository.ts` - `addAuditEntry()` records `OPPORTUNITY_CREATED`.
7. Returns `201` with the created `OpportunitySnapshot`.

Request: Grantee submits a draft application
1. `src/app/api/grantee/applications/[applicationId]/submit/route.ts` - `POST()` reads the route param and requires `application:create`.
2. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` authenticates the session and rejects non-grantee roles before business logic runs.
3. `src/services/granteeApplicationService.ts` - `submitGrantApplication()` verifies org ownership, confirms the application is still in `DRAFT`, and confirms the parent opportunity is `PUBLISHED`.
4. `src/repositories/applicationRepository.ts` - `markApplicationSubmitted()` updates status and `submittedAt`.
5. `src/repositories/auditRepository.ts` - `addAuditEntry()` records `APPLICATION_SUBMITTED`.
6. Returns `200` with the submitted `ApplicationSnapshot`.

Request: Grantor approves a submitted expenditure report
1. `src/app/api/grantor/reports/[reportId]/approve/route.ts` - `POST()` requires `report:approve`.
2. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` authenticates and authorizes the caller.
3. `src/services/reportingService.ts` - `approveAwardReport()` loads the report, resolves the owning award, and verifies the award belongs to the current grantor organization.
4. `src/repositories/reportingRepository.ts` - `approveReport()` marks the child report `APPROVED` and also marks the parent `ReportingPeriodRecord` as `APPROVED`.
5. `src/repositories/auditRepository.ts` - `addAuditEntry()` records `REPORT_APPROVED`.
6. Returns `200` with the approved `ExpenditureReportRecord`.

Request: Unauthorized grantee hits a grantor-only endpoint
1. `src/app/api/grantor/opportunities/route.ts` - `POST()` starts by calling `requireAuthorizedContext()` with `opportunity:manage`.
2. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` builds the `RequestContext`.
3. `src/lib/auth/permissions.ts` - `assertCan()` sees that `GRANTEE_ADMIN` is not in the `opportunity:manage` permission matrix.
4. `src/lib/http/api-errors.ts` - `AuthorizationError` is thrown with status `403`.
5. `src/lib/http/route-helpers.ts` - `handleRoute()` catches the error and converts it into the shared JSON failure shape.
6. Returns `403` with `{ ok: false, error: { code: "FORBIDDEN", ... } }`.

Request: Grantor tries to complete closeout too early
1. `src/app/api/grantor/awards/[awardId]/closeout/route.ts` - `POST()` requires `award:manage` and parses the closeout action.
2. `src/lib/validation/award-schemas.ts` - `parseCloseoutActionInput()` restricts the action to `START` or `COMPLETE`.
3. `src/services/awardManagementService.ts` - `changeAwardCloseoutState()` branches to the completion flow and calls `assertAwardCloseoutReady()`.
4. `src/repositories/awardRepository.ts` - `assertAwardCloseoutReady()` inspects `ComplianceRequirementRecord[]` and `ReportingPeriodRecord[]` for open items.
5. `src/lib/http/api-errors.ts` - `ConflictError` is thrown when unresolved requirements or periods remain.
6. `src/lib/http/route-helpers.ts` - `handleRoute()` maps the conflict into the shared JSON error shape.
7. Returns `409` with `{ ok: false, error: { code: "CONFLICT", ... } }`.
