/**
 * What this file does:
 * Approves a submitted expenditure report from the grantor side.
 * What calls it:
 * Grantor award management UI.
 * What it calls:
 * Auth context and the reporting service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Authorizing the action against the current portal instead of the report's owning award.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { approveAwardReport } from "@/services/reportingService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reportId: string }> },
) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "report:approve",
    );
    const { reportId } = await params;
    return jsonOk(approveAwardReport(context, reportId));
  });
}
