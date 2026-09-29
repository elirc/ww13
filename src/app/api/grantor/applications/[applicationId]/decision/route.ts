/**
 * What this file does:
 * Accepts grantor review decisions and routes them through the application-to-award workflow.
 * What calls it:
 * Grantor review actions in the portal UI.
 * What it calls:
 * Request-context authorization, decision validation, and the review service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting a route choose different repository calls for award vs reject instead of keeping one service entry point.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseDecideApplicationInput } from "@/lib/validation/application-schemas";
import { decideGrantApplication } from "@/services/grantReviewService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ applicationId: string }> },
) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "application:review",
    );
    const { applicationId } = await params;
    const input = parseDecideApplicationInput(await request.json());
    return jsonOk(decideGrantApplication(context, { ...input, applicationId }));
  });
}
