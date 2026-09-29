/**
 * What this file does:
 * Drives the closeout state transition for an award.
 * What calls it:
 * Grantor closeout actions in the portal.
 * What it calls:
 * Authorization, closeout payload validation, and the award management service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting the client flip a status string directly instead of enforcing preconditions in the service layer.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseCloseoutActionInput } from "@/lib/validation/award-schemas";
import { changeAwardCloseoutState } from "@/services/awardManagementService";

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
    const input = parseCloseoutActionInput(await request.json());
    return jsonOk(changeAwardCloseoutState(context, awardId, input.action));
  });
}
