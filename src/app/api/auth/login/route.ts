/**
 * What this file does:
 * Accepts login requests, validates credentials, and sets the signed session cookie.
 * What calls it:
 * `src/components/auth/login-form.tsx`.
 * What it calls:
 * Auth validation, auth service, and session helpers.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mixing cookie creation and credential parsing together before validation has even run.
 */

import { buildSessionSetCookieHeader } from "@/lib/auth/session";
import { handleRoute, jsonOk } from "@/lib/http/route-helpers";
import { parseLoginInput } from "@/lib/validation/auth-schemas";
import { loginUser } from "@/services/authService";

export async function POST(request: Request) {
  return handleRoute(async () => {
    const input = parseLoginInput(await request.json());
    const result = loginUser(input.email, input.password);
    const response = jsonOk({
      portal: result.portal,
      userName: result.userName,
      organizationName: result.organizationName,
    });

    response.headers.set("Set-Cookie", buildSessionSetCookieHeader(result.userId));
    return response;
  });
}
