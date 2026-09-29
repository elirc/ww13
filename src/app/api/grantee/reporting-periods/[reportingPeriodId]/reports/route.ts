/**
 * What this file does:
 * Submits a report against an open reporting period.
 * What calls it:
 * Grantee reporting UI.
 * What it calls:
 * Grantee auth context, report validation, and the reporting service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting the client specify the award ID directly even though the reporting period already determines it.
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseSubmitReportInput } from "@/lib/validation/award-schemas";
import { submitAwardReport } from "@/services/reportingService";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reportingPeriodId: string }> },
) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "report:submit",
    );
    const { reportingPeriodId } = await params;
    const input = parseSubmitReportInput(await request.json());
    return jsonOk(submitAwardReport(context, reportingPeriodId, input), { status: 201 });
  });
}
