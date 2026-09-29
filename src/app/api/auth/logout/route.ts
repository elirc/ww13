/**
 * What this file does:
 * Clears the signed session cookie.
 * What calls it:
 * `src/components/layout/logout-button.tsx`.
 * What it calls:
 * The session cookie helper.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Returning success without actually expiring the cookie on the browser.
 */

import { buildSessionClearCookieHeader } from "@/lib/auth/session";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";

export async function POST() {
  return handleRoute(async () => {
    const response = jsonOk({ cleared: true });
    response.headers.set("Set-Cookie", buildSessionClearCookieHeader());
    return response;
  });
}
