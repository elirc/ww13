# Trace lab

Use fixtures from [runtime-report-submit-atomicity.test.mjs](../tests/runtime-report-submit-atomicity.test.mjs). For invalid input, trace `input.reportingPeriodId = missing`; `state.reportingPeriods.find(...) = undefined`; the error receives `Reporting period not found`; `state.reports` is never changed. The callback exits before insertion. For valid input, `period` references `period-1`; `report.id` is `report-new`; `unshift` places it at index zero; the same period object receives SUBMITTED; the report is returned.

| observation | invalid branch | success branch |
|---|---|---|
| parent lookup | undefined | period-1 object |
| report write | zero | one |
| parent write | zero | one status change |
| return | throw | report record |

Instrument `mutateStore` with events if you need a debugger checkpoint. Expected success ordering is lookup, insertion, status assignment, return. Do not infer that audit happens here; audit is called by [reportingService.ts](../src/services/reportingService.ts) after repository return. This boundary helps diagnose duplicate audit rows.

A final trace question: if lookup succeeds but status assignment later throws, could the child remain? With plain objects, yes. The patch narrows the known failure window but is not a transaction. That is why the course claims prevention of the missing-parent orphan only, rather than universal atomicity. Trace the service caller next to see where authorization and audit enter the sequence.

For approval, add a trace row: existing orphan report -> missing parent -> NotFoundError -> unchanged child. The successful row is existing child -> existing parent -> child approval fields -> parent APPROVED -> same child returned. These two new traces distinguish insertion corruption from in-place mutation corruption.
