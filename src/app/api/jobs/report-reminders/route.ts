/**
 * What this file does:
 * Exposes the simulated report reminder job as an authenticated internal endpoint.
 * What calls it:
 * Grantor operational tools in the portal.
 * What it calls:
 * Job authorization and the reminder-job service.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Leaving internal jobs unauthenticated because "only the UI calls them."
 */

import { requireAuthorizedContext } from "@/lib/auth/request-context";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { runReportingReminderJob } from "@/services/reminderJobService";

export async function POST(request: Request) {
  return handleRoute(async () => {
    const context = requireAuthorizedContext(
      request.headers.get("cookie"),
      "job:run",
    );
    return jsonOk(runReportingReminderJob(context));
  });
}
