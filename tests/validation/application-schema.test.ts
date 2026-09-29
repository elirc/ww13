import assert from "node:assert/strict";
import { test } from "node:test";

import { ValidationError } from "@/lib/http/api-errors";
import { parseCreateApplicationInput } from "@/lib/validation/application-schemas";

// Why this matters:
// Request totals that do not match the submitted budget are a classic downstream reporting bug.
// This catches the case where finance data looks internally inconsistent but still enters the system.
test("application schema rejects mismatched budget totals", () => {
  assert.throws(
    () =>
      parseCreateApplicationInput({
        opportunityId: "opp_arts_capacity_2026",
        title: "Mismatch request",
        projectSummary: "Totals should fail",
        amountRequested: 100000,
        budgetLines: [
          { category: "Program staff", amount: 45000 },
          { category: "Contractors", amount: 25000 },
        ],
      }),
    (error: unknown) => {
      assert.ok(error instanceof ValidationError);
      assert.match(error.message, /sum of all budget lines/i);
      return true;
    },
  );
});
