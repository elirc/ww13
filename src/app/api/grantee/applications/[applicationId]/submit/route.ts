/**
 * What this file does:
 * Moves a draft application into the submitted state.
 * What calls it:
 * The grantee portal application list.
 * What it calls:
 * Grantee authorization and the application submission service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Checking only for a logged-in user and not the owning organization on the application.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { submitGrantApplication } from "@/services/granteeApplicationService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ applicationId: string }> },
) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "application:create",
    );
    const { applicationId } = await params;
    return jsonOk(submitGrantApplication(context, applicationId));
  });
}
