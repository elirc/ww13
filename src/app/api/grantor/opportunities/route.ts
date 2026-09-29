/**
 * What this file does:
 * Lists and creates grantor opportunities inside the authenticated grantor workspace.
 * What calls it:
 * Grantor portal UI actions and any external client reading the grantor opportunity API.
 * What it calls:
 * Request-context authorization, opportunity validation, and the grantor opportunity service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reusing the grantee opportunity listing route and forgetting to re-scope by the grantor organization.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseCreateOpportunityInput } from "@/lib/validation/opportunity-schemas";
import {
  createGrantOpportunity,
  listGrantorOpportunityWorkspace,
} from "@/services/grantorOpportunityService";

export async function GET(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "opportunity:manage",
    );
    return jsonOk(listGrantorOpportunityWorkspace(context));
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "opportunity:manage",
    );
    const input = parseCreateOpportunityInput(await request.json());
    return jsonOk(createGrantOpportunity(context, input), { status: 201 });
  });
}
