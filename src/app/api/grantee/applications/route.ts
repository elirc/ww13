/**
 * What this file does:
 * Lists and creates applications for the authenticated grantee organization.
 * What calls it:
 * Grantee portal UI and request-lifecycle docs.
 * What it calls:
 * Auth context, application validation, and the grantee application service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Trusting a grantee-provided organization ID in the payload instead of using the authenticated context.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseCreateApplicationInput } from "@/lib/validation/application-schemas";
import {
  createGrantApplication,
  listGranteeApplicationWorkspace,
} from "@/services/granteeApplicationService";

export async function GET(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "application:create",
    );
    return jsonOk(listGranteeApplicationWorkspace(context));
  });
}

export async function POST(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "application:create",
    );
    const input = parseCreateApplicationInput(await request.json());
    return jsonOk(createGrantApplication(context, input), { status: 201 });
  });
}
