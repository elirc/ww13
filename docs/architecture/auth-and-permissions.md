# Auth And Permissions

Authorization is checked in three places: the session cookie, the action matrix, and ownership checks in services. This page walks through each with line references and then lists gaps.

## 1. Login and the session cookie

1. `POST /api/auth/login` (`src/app/api/auth/login/route.ts:17-30`) parses the body with `parseLoginInput` (`src/lib/validation/auth-schemas.ts:19-26`). The email is lowercased (`:23`).
2. `loginUser(email, password)` (`src/services/authService.ts:18-53`):
   - finds the user by exact email (`src/repositories/userRepository.ts:16-18`);
   - runs `verifyPassword` (`src/lib/auth/passwords.ts:18-31`), which uses `scryptSync` with a per-user salt and compares with `timingSafeEqual` after a length check;
   - picks the portal with `isGrantorRole` (`:36`);
   - writes a `LOGIN` audit entry (`:38-45`).
3. The route sets `Set-Cookie: grant_portal_session=<payload>.<sig>; Path=/; HttpOnly; SameSite=Lax; Max-Age=28800` (`login/route.ts:27`; `src/lib/auth/session.ts:73-76`).

**Cookie format.** `createSessionCookieValue` (`session.ts:39-44`) base64url-encodes `{ userId, expiresAt: now + 8h }` and appends `HMAC-SHA256(payload)` in base64url. The secret is `SESSION_SECRET`, or `"learning-project-session-secret"` if that is unset (`:16`, `:23-25`).

**Verification order.** `verifySessionCookieValue` (`:46-71`):
1. splits on `.`;
2. recomputes the signature;
3. compares lengths, then `timingSafeEqual` (`:61-67`);
4. only then runs `JSON.parse` (`:69`) and rejects expired payloads (`:70`).

Checking the signature before parsing means attacker-controlled JSON never reaches the parser.

**Logout.** `POST /api/auth/logout` (`src/app/api/auth/logout/route.ts:15-21`) only sends an expired cookie (`session.ts:78-80`). There is no server-side session record, so a copied cookie stays valid until its `expiresAt`, up to 8 hours.

**Seed timing note.** All password hashes are computed when `seed-data.ts` is imported (`createUser`, `src/lib/db/seed-data.ts:15-25`, which calls `hashPassword`). An unknown email returns at `authService.ts:25-27` without running scrypt, while a known email runs it. The response-time difference reveals which emails are registered.

## 2. Request context

`getRequestContextFromCookieHeader(cookieHeader)` (`src/lib/auth/request-context.ts:39-58`):
1. parses the raw `Cookie` header into a map (`parseCookieHeader`, `:23-37`, which correctly re-joins values containing `=`);
2. verifies the session cookie and returns 401 if it fails (`:41-45`);
3. loads the user and returns 401 if missing (`:47-50`);
4. loads the user's single organization and returns 401 if missing (`:52-55`);
5. returns `{ user, organization }` (`RequestContext`, `src/types/domain.ts:241-244`).

Each user belongs to exactly one organization (`UserRecord.organizationId`). There is no organization switcher.

`requireAuthorizedContext(cookieHeader, action)` (`:60-68`) builds the context and calls `assertCan(context, action)`. Every protected route handler calls it as its first statement.

Pages use `getPageRequestContext()` (`src/lib/auth/page-context.ts:18-32`). It reads the cookie through `next/headers`, rebuilds a one-cookie header, and **swallows every error** to `null` (`:29-31`). The page then redirects to `/login` (`src/app/grantor/page.tsx:21-24`).

## 3. The action matrix

`permissionMatrix` (`src/lib/auth/permissions.ts:24-32`) maps each action to the roles that may perform it:

| Action | PLATFORM_ADMIN | GRANTOR_ADMIN | GRANTOR_REVIEWER | GRANTEE_ADMIN | GRANTEE_MANAGER |
| --- | --- | --- | --- | --- | --- |
| `opportunity:manage` | yes | yes | - | - | - |
| `application:review` | yes | yes | yes | - | - |
| `application:create` | yes | - | - | yes | yes |
| `award:manage` | yes | yes | - | - | - |
| `report:submit` | yes | - | - | yes | yes |
| `report:approve` | yes | yes | yes | - | - |
| `job:run` | yes | yes | - | - | - |

Things the table shows that the earlier version of this doc did not:

- **`application:review` includes deciding.** The decision route requires only `application:review` (`src/app/api/grantor/applications/[applicationId]/decision/route.ts:22-25`). A `GRANTOR_REVIEWER` can therefore award money, including choosing `awardAmount`.
- **`application:create` is reused for reads and for submission.** `GET /api/grantee/applications`, `GET /api/grantee/opportunities`, and `POST .../submit` all require it. A `GRANTEE_MANAGER` can submit applications. There is no separate submit permission.
- **Read routes reuse write permissions.** For example, `GET /api/grantor/opportunities` requires `opportunity:manage` (`src/app/api/grantor/opportunities/route.ts:22-25`), so a reviewer cannot list opportunities through the API, even though the grantor page shows them to the reviewer through `getGrantorDashboard`.

Portal access is separate from the matrix: `assertGrantorPortalAccess` and `assertGranteePortalAccess` (`request-context.ts:70-80`) use `isGrantorRole` and `isGranteeRole` (`permissions.ts:45-51`). Both helpers return true for `PLATFORM_ADMIN`.

## 4. Ownership checks in services

Repositories fetch by id without scoping. Services then compare ownership and throw `NotFoundError` (404, not 403), so they do not confirm that a foreign record exists:

| Service function | Compared field | Lines |
| --- | --- | --- |
| `publishGrantOpportunity` | `opportunity.grantorOrganizationId` | `src/services/grantorOpportunityService.ts:73-78` |
| `createGrantOpportunity` | program belongs to org | `grantorOpportunityService.ts:43-49` |
| `submitGrantApplication` | `application.granteeOrganizationId` | `src/services/granteeApplicationService.ts:70-75` |
| `decideGrantApplication` | `application.grantorOrganizationId` | `src/services/grantReviewService.ts:32-37` |
| `updateAwardBudget`, `createAwardSubaward`, `changeAwardCloseoutState` | `award.grantorOrganizationId` | `src/services/awardManagementService.ts:34-39`, `:69-74`, `:96-101` |
| `submitAwardReport` | `award.granteeOrganizationId` | `src/services/reportingService.ts:35-40` |
| `approveAwardReport` | `award.grantorOrganizationId` | `reportingService.ts:71-76` |

Every row except `createGrantOpportunity` starts with `context.user.role !== "PLATFORM_ADMIN" && ...`, so platform admins skip ownership entirely.

**One gap: `createGrantApplication` has no ownership-style check.** It verifies only that the opportunity is `PUBLISHED` (`granteeApplicationService.ts:43-46`). That is reasonable, since any grantee may apply. But it does not check the opportunity's `opensAt` or `closesAt` window, and it does not check `amountRequested` against `fundingFloor` or `fundingCeiling`. The seeded opportunity closes on `2026-05-15` (`src/lib/db/seed-data.ts`, `opp_arts_capacity_2026`) and still accepts applications.

## 5. Data isolation (no `tenantId`)

List queries filter by organization in the repository:

- `listGrantorOpportunities` filters on `grantorOrganizationId` (`src/repositories/opportunityRepository.ts:43-49`).
- `listPublishedOpportunities` is **unscoped by design**: every grantee sees every published opportunity (`:51-56`).
- `listGrantorApplications` and `listGranteeApplications` filter on their side's organization (`src/repositories/applicationRepository.ts:55-68`).
- `listGrantorAwards` and `listGranteeAwards` do the same (`src/repositories/awardRepository.ts:77-89`).
- `listNotificationsForOrganization` filters on `organizationId` (`src/repositories/auditRepository.ts:59-63`).

Applications and awards carry both `grantorOrganizationId` and `granteeOrganizationId`. The grantor side is **copied from the opportunity** when the application is created (`applicationRepository.ts:84`), so a grantee cannot choose which grantor sees their application.

Adding real tenancy later would need:
- membership records, because users currently have exactly one `organizationId`;
- an active-organization choice in `RequestContext`;
- scoping on the `require*ById` lookups instead of in each service;
- an explicit rule for cross-organization records (applications, awards), which both sides read.

## Senior review findings

1. **A grantor reviewer can issue awards of any size.** `application:review` gates decisions, and `parseDecideApplicationInput` only requires `awardAmount > 0` (`src/lib/validation/application-schemas.ts:76-83`). Nothing compares it with `amountRequested` or the opportunity's `fundingCeiling`.
2. **`PLATFORM_ADMIN` acts as both portals while belonging to a grantor organization** (`seed-data.ts:71`). Grantee-side actions it performs, such as creating applications or submitting reports, record `granteeOrganizationId = org_grantor_cityarts`.
3. **The default session secret is public** (`session.ts:16`).
4. **Login reveals which emails exist** through timing (section 1), and nothing rate-limits login attempts.
5. **Errors from `getPageRequestContext` are swallowed** (`page-context.ts:29-31`). A missing organization and a corrupt cookie both look like "not logged in".

## Exercises

1. **Goal:** Show that a tampered cookie cannot reach `JSON.parse`.
   **Check:** Change one character of the payload part. `sign(encodedPayload)` at `session.ts:57` changes, `timingSafeEqual` fails at `:65`, and the function returns `null` at `:66` before `:69` runs.
2. **Goal:** Determine what a `GRANTEE_MANAGER` can do that you might not expect.
   **Check:** The `application:create` and `report:submit` rows (`permissions.ts:27`, `:29`). The manager can create **and submit** applications and file reports.
3. **Goal:** Find the response a grantor in another organization gets when approving Eastside's report.
   **Check:** `approveAwardReport` loads the report, then the award, and compares `award.grantorOrganizationId` (`reportingService.ts:67-76`). The result is 404 "Report not found in your grantor workspace", not 403.
4. **Goal:** Confirm that `PLATFORM_ADMIN` lands on the grantor portal.
   **Check:** `src/app/page.tsx:21` redirects `GRANTOR*` and `PLATFORM_ADMIN` to `/grantor`. `loginUser` makes the same choice through `isGrantorRole` (`authService.ts:36`).
