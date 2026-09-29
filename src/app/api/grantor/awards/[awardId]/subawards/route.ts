/**
 * What this file does:
 * Creates subawards inside a grantor-managed award.
 * What calls it:
 * Grantor award actions in the portal.
 * What it calls:
 * Authorization, subaward validation, and award management service logic.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Treating subawards like free-form child rows without checking they belong to an accessible award.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseCreateSubawardInput } from "@/lib/validation/award-schemas";
import { createAwardSubaward } from "@/services/awardManagementService";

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
    const input = parseCreateSubawardInput(await request.json());
    return jsonOk(createAwardSubaward(context, awardId, input), { status: 201 });
  });
}
