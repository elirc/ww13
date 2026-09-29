# Practice lab

Exercise one: read [reportingRepository.ts](../src/repositories/reportingRepository.ts) and predict state after `submitReport` receives `reportingPeriodId: "absent"`. Record report count, period statuses, and thrown error. Compare with the first test in [runtime-report-submit-atomicity.test.mjs](../tests/runtime-report-submit-atomicity.test.mjs). A complete answer says the count is unchanged and NotFoundError is thrown before insertion.

Exercise two: add period `period-2`, status OPEN, and call submission twice. Decide whether the repository prevents duplicates. It does not: this fix checks parent existence and updates status, but adds no idempotency. Propose an application request key or database uniqueness rule before implementing either.

Exercise three: change a period to APPROVED and submit directly through the repository. Should it reject? The repository does not enforce OPEN; that policy belongs to [reportingService.ts](../src/services/reportingService.ts). Explain why adding service policy here might protect direct callers but duplicate lifecycle logic. A strong review distinguishes referential integrity from authorization and status policy.

Exercise four: make `mutateStore` clone state and commit only after the callback returns. Predict whether the old ordering would still leave an orphan. It would not, because the adapter would roll back, yet precondition-first remains clearer and safer for the current store. State which test still matters under that adapter: rejection still confirms no committed child.

Additional exercise: create a SUBMITTED report whose reportingPeriodId is absent. Predict approveReport's error and all three approval fields afterward. Explain why checking only array length would fail to detect the original approval corruption.
