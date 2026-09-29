/**
 * What this file does:
 * Lists published opportunities available to grantees.
 * What calls it:
 * External consumers and learning traces.
 * What it calls:
 * Grantee auth context and dashboard aggregation.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Copying the grantor opportunity route and accidentally exposing drafts.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { getGranteeDashboard } from "@/services/dashboardService";

export async function GET(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "application:create",
    );
    return jsonOk({ opportunities: getGranteeDashboard(context).opportunities });
  });
}
