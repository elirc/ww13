# Testing Rationale

`tests/routes/grantor-opportunity-route.test.ts` - `grantor endpoint guard rejects grantee role with a 403 authorization error`
This test matters because a protected endpoint is only as safe as the auth guard it executes before the service layer. The failure mode here is role confusion: a grantee session reaches a grantor-only action because the route boundary trusted "logged in" more than "authorized." A fuller production suite would also execute the actual Next route handler end-to-end, assert the JSON error shape, and cover unauthenticated `401` failures alongside `403`.

`tests/validation/application-schema.test.ts` - `application schema rejects mismatched budget totals`
This test matters because budget inconsistencies are the kind of defect that survives demos and explodes during review, reporting, or finance reconciliation. The failure mode is accepting an application whose headline request total does not match the line items the reviewer is supposed to approve. A fuller production suite would add more schema cases: negative numbers, empty categories, malformed arrays, and regression tests around numeric parsing from strings.

`tests/services/closeout-transition.test.ts` - `award closeout cannot complete while reporting and compliance work is still open`
This test matters because closeout is a terminal workflow transition with external consequences. The failure mode is allowing staff to mark an award closed while required reports or compliance artifacts are still unresolved, which creates both audit and operational risk. A fuller production suite would test both sides of the branch: successful closeout after all requirements are satisfied, and idempotency behavior if the action is retried.

`tests/services/grantee-data-isolation.test.ts` - `grantee dashboard only returns the current organization's applications`
This test matters because cross-organization data leakage is one of the highest-severity defects in a shared business app. The failure mode is a dashboard aggregation query that accidentally includes another grantee's application because a repository filter was skipped or widened. A fuller production suite would extend this to awards, documents, report visibility, and grantor-facing isolation across multiple grantor organizations.
