/**
 * What this file does:
 * Bridges Next's cookie API into the pure request-context builder used across the rest of the app.
 * What calls it:
 * Server-rendered pages under `src/app`.
 * What it calls:
 * `next/headers` and `src/lib/auth/request-context.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mixing Next-specific APIs into core auth helpers and making the whole auth boundary harder to test.
 */

import { cookies } from "next/headers";

import { getSessionCookieName } from "@/lib/auth/session";
import { getRequestContextFromCookieHeader } from "@/lib/auth/request-context";
import type { RequestContext } from "@/types/domain";

export async function getPageRequestContext(): Promise<RequestContext | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(getSessionCookieName());
  if (!sessionCookie) {
    return null;
  }

  try {
    return getRequestContextFromCookieHeader(
      `${getSessionCookieName()}=${sessionCookie.value}`,
    );
  } catch {
    return null;
  }
}
