# Worked change

The relevant before fragment in [the snapshot](snapshots/src-repositories-reportingRepository.ts.before) was:

```ts
state.reports.unshift(report);
const period = state.reportingPeriods.find((item) => item.id === input.reportingPeriodId);
if (!period) throw new NotFoundError("Reporting period not found");
period.status = "SUBMITTED";
```

That sequence has a visible failure: `unshift` succeeds, then the lookup throws. The after fragment in [reportingRepository.ts](../src/repositories/reportingRepository.ts) is:

```ts
const period = state.reportingPeriods.find((item) => item.id === input.reportingPeriodId);
if (!period) throw new NotFoundError("Reporting period not found");
state.reports.unshift(report);
period.status = "SUBMITTED";
```

The edit is intentionally small. It does not move service authorization or redesign the store. The first test in [runtime-report-submit-atomicity.test.mjs](../tests/runtime-report-submit-atomicity.test.mjs) calls actual `submitReport` with `missing`, records the original report count, expects the error, and proves no missing-period child appears. The second calls the same function with `period-1`, then checks the generated report, SUBMITTED status, and parent status.

Reviewers should ask whether a returned object could be published before all required relationships are known. Here `report` is constructed before the callback, but it is not inserted into state until after the parent check. That preserves input-derived data while preventing publication. A broader fix would need transaction semantics around audit and response work; this patch stays at the repository invariant.

The approval correction follows the same order: find report, find parent, reject if either is absent, then change child approval fields and parent status. Previously an orphan report could become APPROVED even though the call threw. The new test serializes the whole fixture before and after refusal, protecting status, approver and timestamp as well as collection size.
