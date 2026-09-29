/**
 * What this file does:
 * Lists awards visible to the grantee organization.
 * What calls it:
 * External consumers and documentation flow traces.
 * What it calls:
 * Auth context and the grantee reporting service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Forgetting that award visibility is grantee-owned on this route, not grantor-owned.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { listGranteeAwardWorkspace } from "@/services/reportingService";

export async function GET(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "report:submit",
    );
    return jsonOk({ awards: listGranteeAwardWorkspace(context) });
  });
}
