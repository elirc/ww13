import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { AuthorizationError } from "@/lib/http/api-errors";
import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { buildCookieHeader, resetDemoStore } from "../helpers/test-context";

beforeEach(() => {
  resetDemoStore();
});

// Why this matters:
// A protected endpoint is only as safe as the auth guard it uses before work reaches the service layer.
// This catches the production bug where a grantee session is mistakenly accepted by a grantor-only endpoint helper.
test("grantor endpoint guard rejects grantee role with a 403 authorization error", () => {
  assert.throws(
    () =>
      requireAuthorizedContext(
        buildCookieHeader("user_grantee_admin"),
        "opportunity:manage",
      ),
    (error: unknown) => {
      assert.ok(error instanceof AuthorizationError);
      assert.equal(error.statusCode, 403);
      return true;
    },
  );
});
