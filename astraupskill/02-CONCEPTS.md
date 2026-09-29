# Parent-child invariants and mutation ordering

A report belongs to a reporting period through `reportingPeriodId`. That relationship is meaningful only if the parent exists. Submission also synchronizes workflow state: accepting a report changes the period from OPEN to SUBMITTED. These facts create an invariant: after success, one new child exists and its parent is SUBMITTED; after rejection, neither changes.

The old code violated the rejection half. It inserted the child, searched for the parent, and threw. Because [mutateStore](../src/lib/db/store.ts) does not roll back its callback, the exception did not undo `unshift`. The patch in [reportingRepository.ts](../src/repositories/reportingRepository.ts) reverses the statements. This is precondition-before-effect. It remains useful with a future database transaction because less work occurs before a known failure.

| step | missing period | valid period |
|---|---|---|
| lookup | throw NotFoundError | retain parent |
| insert | skipped | prepend report |
| parent status | unchanged | SUBMITTED |
| result | exception | report record |

The change does not claim concurrency safety, durable rollback, or uniqueness. Those require persistence constraints and transaction policy. It establishes a narrower repository contract: `submitReport` will not create a child for an unknown parent. A reviewer should distinguish this referential guarantee from the service’s ownership and lifecycle checks. That separation keeps future fixes small and prevents tests from claiming authorization coverage they do not execute.
