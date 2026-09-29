# Testing and debugging the failure

The runnable check is `node --experimental-vm-modules --test tests/runtime-report-submit-atomicity.test.mjs`. It imports [load-typescript.mjs](../tests/helpers/load-typescript.mjs), so the test executes the repository TypeScript after stripping types instead of copying the algorithm into JavaScript. The loader stubs only the store, ID generator and type-only module; the actual error classes execute. The evidence is [the TAP log](evidence/crud-b05-astra-runtime.log).

A debugging experiment is to restore the snapshot ordering temporarily. The missing-period case still throws, but the report count assertion fails. That distinction matters: checking only `assert.throws` certifies the visible error while missing corrupted state. A second diagnostic prints `state.reports.map((r) => r.reportingPeriodId)` before and after; the invalid call must produce the same array.

The success case checks both sides. It verifies the new report is first, has SUBMITTED status, and that the existing period also becomes SUBMITTED. This catches a patch that moves the guard but forgets the parent update. Explicit fixtures keep the expected count auditable.

The harness does not execute Next parsing, authentication, a real database, or concurrent requests. Those require follow-up checks. Its strength is narrower: actual repository control flow and error branch behavior run with observable state. When a test fails, inspect the first mutation in the callback, then compare the source to the exact snapshot.
