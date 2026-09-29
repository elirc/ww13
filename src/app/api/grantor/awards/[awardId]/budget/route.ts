/**
 * What this file does:
 * Replaces an award's budget allocations after validating the full payload.
 * What calls it:
 * Grantor award budget actions in the portal.
 * What it calls:
 * Auth context, award payload validation, and the award management service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Updating individual budget rows from the UI without ever checking that the final total still equals the award amount.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseBudgetAllocationInput } from "@/lib/validation/award-schemas";
import { updateAwardBudget } from "@/services/awardManagementService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ awardId: string }> },
) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "award:manage",
    );
    const { awardId } = await params;
    const allocations = parseBudgetAllocationInput(await request.json());
    return jsonOk(updateAwardBudget(context, awardId, allocations));
  });
}
