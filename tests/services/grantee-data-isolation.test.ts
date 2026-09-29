import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";

import { getGranteeDashboard } from "@/services/dashboardService";
import { createRequestContext, resetDemoStore } from "../helpers/test-context";

beforeEach(() => {
  resetDemoStore();
});

// Why this matters:
// Organization scoping is the minimum protection against cross-customer data leaks in a shared product.
// This catches the bug where a grantee dashboard query accidentally returns another grantee's application.
test("grantee dashboard only returns the current organization's applications", () => {
  const context = createRequestContext("user_grantee_admin");
  const dashboard = getGranteeDashboard(context);

  assert.deepEqual(
    dashboard.applications.map((application) => application.id),
    ["app_eastside_arts_capacity"],
  );
});
