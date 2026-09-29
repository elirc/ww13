/**
 * What this file does:
 * Publishes a draft opportunity so grantees can discover it.
 * What calls it:
 * `src/components/grantor/grantor-portal.tsx`.
 * What it calls:
 * Grantor authorization and the publish service function.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Publishing directly in the repository without checking the current user's organization.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { publishGrantOpportunity } from "@/services/grantorOpportunityService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ opportunityId: string }> },
) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "opportunity:manage",
    );
    const { opportunityId } = await params;
    return jsonOk(publishGrantOpportunity(context, opportunityId));
  });
}
