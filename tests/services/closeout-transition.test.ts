import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { ConflictError } from "@/lib/http/api-errors";
import { changeAwardCloseoutState } from "@/services/awardManagementService";
import { createRequestContext, resetDemoStore } from "../helpers/test-context";

beforeEach(() => {
  resetDemoStore();
});

// Why this matters:
// Closeout is a terminal transition, so allowing it too early creates reporting gaps and compliance exposure.
// This catches the production bug where teams mark awards closed while required reports or certifications are still open.
test("award closeout cannot complete while reporting and compliance work is still open", () => {
  const context = createRequestContext("user_grantor_admin");

  assert.throws(
    () => changeAwardCloseoutState(context, "award_eastside_2026", "COMPLETE"),
    (error: unknown) => {
      assert.ok(error instanceof ConflictError);
      assert.match(error.message, /cannot complete closeout/i);
      return true;
    },
  );
});
