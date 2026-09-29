# Load-Bearing Files

## src/lib/auth/request-context.ts
- What it does: Converts cookies into trusted `RequestContext` objects and enforces action-level authorization.
- What calls it: All route handlers, including `src/app/api/grantor/opportunities/route.ts` and `src/app/api/grantee/applications/route.ts`.
- What it calls: `src/lib/auth/session.ts`, `src/lib/auth/permissions.ts`, and `src/repositories/userRepository.ts`.
- What would break or become insecure if this file were wrong: Protected endpoints would accept forged or under-authorized callers.
- What a junior engineer would likely miswrite here: They would authenticate the user but forget to attach the organization needed for data isolation.

## src/lib/auth/session.ts
- What it does: Signs and verifies the session cookie.
- What calls it: `src/app/api/auth/login/route.ts`, `src/app/api/auth/logout/route.ts`, `src/lib/auth/request-context.ts`, and `src/lib/auth/page-context.ts`.
- What it calls: Node crypto only.
- What would break or become insecure if this file were wrong: Users could forge roles by tampering with cookies or expired sessions could remain valid.
- What a junior engineer would likely miswrite here: They would skip HMAC signing or compare signatures unsafely.

## src/lib/validation/application-schemas.ts
- What it does: Enforces application payload shape and budget-total consistency.
- What calls it: `src/app/api/grantee/applications/route.ts` and `src/app/api/grantor/applications/[applicationId]/decision/route.ts`.
- What it calls: `src/lib/validation/base.ts`.
- What would break or become insecure if this file were wrong: Invalid finance data would enter the workflow and later approval/reporting logic would operate on bad assumptions.
- What a junior engineer would likely miswrite here: They would validate each field separately but skip the cross-field `amountRequested === sum(budgetLines)` rule.

## src/repositories/applicationRepository.ts
- What it does: Stores applications, expands budget lines, and scopes application reads.
- What calls it: `src/services/granteeApplicationService.ts`, `src/services/grantReviewService.ts`, and `src/services/dashboardService.ts`.
- What it calls: `src/lib/db/store.ts` and `src/repositories/opportunityRepository.ts`.
- What would break or become insecure if this file were wrong: Grantee dashboards could leak other organizations' submissions or application snapshots could omit budget/doc context reviewers depend on.
- What a junior engineer would likely miswrite here: They would filter by opportunity visibility instead of `granteeOrganizationId`.

## src/repositories/awardRepository.ts
- What it does: Creates award packages and owns the heaviest lifecycle-related persistence rules.
- What calls it: `src/services/grantReviewService.ts`, `src/services/awardManagementService.ts`, and `src/services/reportingService.ts`.
- What it calls: `src/lib/db/store.ts`, `src/lib/utils/ids.ts`, `src/repositories/applicationRepository.ts`, and `src/repositories/opportunityRepository.ts`.
- What would break or become insecure if this file were wrong: Award issuance, closeout readiness, and grantor/grantee award views would drift apart.
- What a junior engineer would likely miswrite here: They would update the award row but forget to coordinate its dependent reporting and compliance records.

## src/services/grantReviewService.ts
- What it does: Applies application decision rules and creates awards when a decision is `AWARD`.
- What calls it: `src/app/api/grantor/applications/[applicationId]/decision/route.ts`.
- What it calls: `src/repositories/applicationRepository.ts`, `src/repositories/awardRepository.ts`, and `src/repositories/auditRepository.ts`.
- What would break or become insecure if this file were wrong: A reviewer could reject or award applications in invalid states, or the app could land in a partially-awarded condition.
- What a junior engineer would likely miswrite here: They would treat rejection and award as totally separate flows and duplicate ownership checks.

## src/services/awardManagementService.ts
- What it does: Manages post-award changes like budgets, subawards, and closeout state.
- What calls it: `src/app/api/grantor/awards/[awardId]/budget/route.ts`, `src/app/api/grantor/awards/[awardId]/subawards/route.ts`, and `src/app/api/grantor/awards/[awardId]/closeout/route.ts`.
- What it calls: `src/repositories/awardRepository.ts` and `src/repositories/auditRepository.ts`.
- What would break or become insecure if this file were wrong: Awards could close without required reporting/compliance work or budget allocations could stop matching the award amount.
- What a junior engineer would likely miswrite here: They would let the UI drive closeout status instead of guarding the transition here.

## src/services/reportingService.ts
- What it does: Handles grantee report submission and grantor report approval.
- What calls it: `src/app/api/grantee/reporting-periods/[reportingPeriodId]/reports/route.ts` and `src/app/api/grantor/reports/[reportId]/approve/route.ts`.
- What it calls: `src/repositories/reportingRepository.ts`, `src/repositories/awardRepository.ts`, and `src/repositories/auditRepository.ts`.
- What would break or become insecure if this file were wrong: Report approvals could leak across organizations or periods could remain open after approval.
- What a junior engineer would likely miswrite here: They would authorize against the report submitter instead of the award's grantor organization.

## src/services/dashboardService.ts
- What it does: Builds portal-specific read models and metrics.
- What calls it: `src/app/grantor/page.tsx` and `src/app/grantee/page.tsx`.
- What it calls: Notification, opportunity, application, and award repositories.
- What would break or become insecure if this file were wrong: Dashboards would show the wrong organization's records even if the mutation routes were safe.
- What a junior engineer would likely miswrite here: They would query "all relevant things" for the page and forget one of the ownership filters.
