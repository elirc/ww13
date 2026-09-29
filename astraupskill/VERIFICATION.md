# Verification record

The changed baseline is [reportingRepository.ts](../src/repositories/reportingRepository.ts), with exact original bytes preserved at [the snapshot](snapshots/src-repositories-reportingRepository.ts.before). The local runtime test is [runtime-report-submit-atomicity.test.mjs](../tests/runtime-report-submit-atomicity.test.mjs), and captured output is [the TAP evidence](evidence/crud-b05-astra-runtime.log). The executed command was:

```text
node --experimental-vm-modules --test tests/runtime-report-submit-atomicity.test.mjs
```

Result: 5 tests passed and 0 failed. Case one calls actual `submitReport` with a missing parent and proves the report collection remains unchanged. Case two calls the same repository with a valid parent and proves the returned child, report collection, and parent period state agree. The local helper [load-typescript.mjs](../tests/helpers/load-typescript.mjs) provides explicit doubles for store, ID factory and type-only exports.

This evidence does not cover a live Next server, route validation, user permissions, a Prisma adapter, durable transactions, or concurrent writers. The in-memory `mutateStore` contract is intentionally visible in the test. A follow-up should run production persistence and exercise rollback if a database update fails after insertion. Reviewers should confirm the service audit call remains after a successful return. The staged fix is verified for the targeted orphan-child regression with numeric executed count five.

The accepted five-case capture crud-b05-astra-runtime adds orphan approval preservation, valid approval and missing-report refusal. Actual error classes supply statusCode 404 and NOT_FOUND. Approval was corrected during root review; the original snapshot covers both functions. Earlier two-case logs remain workspace evidence but are superseded for delivery.

## Astra execution evidence

The captured focused production-source suite executed 5 tests: all passed, zero failed and zero skipped. Read the [captured output](evidence/crud-b05-astra-runtime.log) and [exact command and limits](evidence/results.json). Earlier check records remain preserved in the workspace.
