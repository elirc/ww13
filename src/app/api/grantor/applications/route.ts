/**
 * What this file does:
 * Lists the applications visible to the current grantor workspace.
 * What calls it:
 * External consumers and the learning docs' request traces.
 * What it calls:
 * Auth context and the grantor dashboard service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Returning every application in the system because "the grantor portal only calls this route anyway."
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { getGrantorDashboard } from "@/services/dashboardService";

export async function GET(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "application:review",
    );
    return jsonOk({ applications: getGrantorDashboard(context).applications });
  });
}
