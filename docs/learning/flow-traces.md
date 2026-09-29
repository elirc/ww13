# Flow Traces

## Flow: Grantor creates and publishes an opportunity
1. `src/components/grantor/grantor-portal.tsx` - `OpportunityCreator` submits the form with `useApiMutation().run("/api/grantor/opportunities", form)`.
2. `src/hooks/use-api-mutation.ts` - `run()` sends `POST /api/grantor/opportunities`.
3. `src/app/api/grantor/opportunities/route.ts` - `POST()` loads auth context and parses the payload.
4. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` verifies the cookie and calls `assertCan(..., "opportunity:manage")`.
5. `src/lib/validation/opportunity-schemas.ts` - `parseCreateOpportunityInput()` validates the request body.
6. `src/services/grantorOpportunityService.ts` - `createGrantOpportunity()` confirms the program belongs to the acting grantor org.
7. `src/repositories/opportunityRepository.ts` - `createOpportunity()` inserts the draft opportunity.
8. `src/repositories/auditRepository.ts` - `addAuditEntry()` writes `OPPORTUNITY_CREATED`.
9. `src/components/grantor/grantor-portal.tsx` - publish button later calls `/api/grantor/opportunities/[opportunityId]/publish`.
10. `src/app/api/grantor/opportunities/[opportunityId]/publish/route.ts` - `POST()` calls `publishGrantOpportunity()`.
11. `src/services/grantorOpportunityService.ts` - `publishGrantOpportunity()` enforces org ownership and `DRAFT` status.
12. `src/repositories/opportunityRepository.ts` - `publishOpportunity()` sets `status` and `publishedAt`.
13. Returns the published `OpportunitySnapshot`.

## Flow: Grantee creates and submits an application
1. `src/components/grantee/grantee-portal.tsx` - `ApplicationCreator` calls `useApiMutation().run("/api/grantee/applications", body)`.
2. `src/hooks/use-api-mutation.ts` - `run()` sends `POST /api/grantee/applications`.
3. `src/app/api/grantee/applications/route.ts` - `POST()` loads auth context and parses the application payload.
4. `src/lib/auth/request-context.ts` - `requireAuthorizedContext(..., "application:create")` authenticates the grantee.
5. `src/lib/validation/application-schemas.ts` - `parseCreateApplicationInput()` validates required fields and budget totals.
6. `src/services/granteeApplicationService.ts` - `createGrantApplication()` checks that the opportunity is `PUBLISHED`.
7. `src/repositories/applicationRepository.ts` - `createApplication()` inserts the application and budget lines.
8. `src/repositories/auditRepository.ts` - `addAuditEntry()` writes `APPLICATION_CREATED`.
9. `src/components/grantee/grantee-portal.tsx` - the draft row's submit button calls `/api/grantee/applications/[applicationId]/submit`.
10. `src/app/api/grantee/applications/[applicationId]/submit/route.ts` - `POST()` calls `submitGrantApplication()`.
11. `src/services/granteeApplicationService.ts` - `submitGrantApplication()` checks organization ownership and parent opportunity status.
12. `src/repositories/applicationRepository.ts` - `markApplicationSubmitted()` sets `status` and `submittedAt`.
13. Returns the submitted `ApplicationSnapshot`.

## Flow: Unauthorized grantee is rejected from a grantor-only action
1. `tests/routes/grantor-opportunity-route.test.ts` - test builds a grantee cookie and calls `requireAuthorizedContext(..., "opportunity:manage")`.
2. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` hydrates the authenticated user.
3. `src/lib/auth/permissions.ts` - `assertCan()` checks the `permissionMatrix`.
4. `src/lib/http/api-errors.ts` - `AuthorizationError` is thrown with status `403`.
5. The route helper would later convert that error to JSON through `src/lib/http/route-helpers.ts` in a real HTTP execution.
6. Returns a `403`-coded authorization failure at the server boundary.

## Flow: Grantor awards an application and creates downstream award records
1. `src/components/grantor/grantor-portal.tsx` - award button calls `useApiMutation().run("/api/grantor/applications/[applicationId]/decision", body)`.
2. `src/hooks/use-api-mutation.ts` - `run()` sends the decision request.
3. `src/app/api/grantor/applications/[applicationId]/decision/route.ts` - `POST()` parses the decision payload.
4. `src/lib/validation/application-schemas.ts` - `parseDecideApplicationInput()` enforces `AWARD` or `REJECT` and requires `awardAmount` for `AWARD`.
5. `src/services/grantReviewService.ts` - `decideGrantApplication()` checks application ownership + status.
6. `src/repositories/applicationRepository.ts` - `recordApplicationDecision()` persists `AWARDED`.
7. `src/repositories/awardRepository.ts` - `createAwardPackage()` inserts the award, default budgets, reporting periods, compliance requirements, and closeout tasks.
8. `src/repositories/auditRepository.ts` - `addAuditEntry()` records `APPLICATION_DECIDED`.
9. Returns `{ application, award }`.

## Flow: Grantee submits a report and grantor approves it
1. `src/components/grantee/grantee-portal.tsx` - `ReportCreator` submits to `/api/grantee/reporting-periods/[reportingPeriodId]/reports`.
2. `src/hooks/use-api-mutation.ts` - `run()` sends the report submission.
3. `src/app/api/grantee/reporting-periods/[reportingPeriodId]/reports/route.ts` - `POST()` parses the report payload.
4. `src/lib/validation/award-schemas.ts` - `parseSubmitReportInput()` validates narrative and `totalSpent`.
5. `src/services/reportingService.ts` - `submitAwardReport()` confirms the award belongs to the grantee org and the period is `OPEN`.
6. `src/repositories/reportingRepository.ts` - `submitReport()` inserts the report and marks the parent reporting period `SUBMITTED`.
7. `src/repositories/auditRepository.ts` - `addAuditEntry()` records `REPORT_SUBMITTED`.
8. `src/components/grantor/grantor-portal.tsx` - grantor clicks approve on the submitted report.
9. `src/app/api/grantor/reports/[reportId]/approve/route.ts` - `POST()` calls `approveAwardReport()`.
10. `src/services/reportingService.ts` - `approveAwardReport()` authorizes against the award's grantor organization.
11. `src/repositories/reportingRepository.ts` - `approveReport()` marks both the report and parent period `APPROVED`.
12. Returns the approved report record.

## Flow: Internal reminder job generates grantee notifications
1. `src/components/grantor/grantor-portal.tsx` - job button calls `useApiMutation().run("/api/jobs/report-reminders", {})`.
2. `src/hooks/use-api-mutation.ts` - `run()` sends `POST /api/jobs/report-reminders`.
3. `src/app/api/jobs/report-reminders/route.ts` - `POST()` requires `job:run`.
4. `src/lib/auth/request-context.ts` - `requireAuthorizedContext()` authenticates the grantor caller.
5. `src/services/reminderJobService.ts` - `runReportingReminderJob()` gathers due periods from `listGrantorAwards()`.
6. `src/repositories/auditRepository.ts` - `addNotification()` writes grantee-facing reminders.
7. `src/repositories/auditRepository.ts` - `addAuditEntry()` records `REMINDER_JOB_RAN`.
8. Returns `{ remindersCreated }`.
