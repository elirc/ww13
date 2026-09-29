/**
 * What this file does:
 * Creates and verifies signed session cookies for the demo auth flow.
 * What calls it:
 * `src/services/authService.ts`, route handlers, and server pages that read the current user.
 * What it calls:
 * Node crypto for HMAC signing.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Trusting unsigned JSON in a cookie, which turns the whole RBAC model into client-controlled data.
 */

import { createHmac, timingSafeEqual } from "node:crypto";

const SESSION_COOKIE = "grant_portal_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;
const DEFAULT_SECRET = "learning-project-session-secret";

export interface SessionPayload {
  userId: string;
  expiresAt: number;
}

function getSessionSecret(): string {
  return process.env.SESSION_SECRET ?? DEFAULT_SECRET;
}

function base64UrlEncode(value: string): string {
  return Buffer.from(value, "utf8").toString("base64url");
}

function base64UrlDecode(value: string): string {
  return Buffer.from(value, "base64url").toString("utf8");
}

function sign(value: string): string {
  return createHmac("sha256", getSessionSecret()).update(value).digest("base64url");
}

export function createSessionCookieValue(userId: string): string {
  const payload: SessionPayload = { userId, expiresAt: Date.now() + SESSION_TTL_MS };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signature = sign(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

export function verifySessionCookieValue(cookieValue: string | undefined): SessionPayload | null {
  if (!cookieValue) {
    return null;
  }

  const [encodedPayload, providedSignature] = cookieValue.split(".");
  if (!encodedPayload || !providedSignature) {
    return null;
  }

  // ⚠️ SENIOR NOTE: Signature verification must happen before JSON parse or malformed attacker input can become an error-based oracle.
  const expectedSignature = sign(encodedPayload);
  const providedBuffer = Buffer.from(providedSignature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (providedBuffer.length !== expectedBuffer.length) {
    return null;
  }

  if (!timingSafeEqual(providedBuffer, expectedBuffer)) {
    return null;
  }

  const payload = JSON.parse(base64UrlDecode(encodedPayload)) as SessionPayload;
  return payload.expiresAt < Date.now() ? null : payload;
}

export function buildSessionSetCookieHeader(userId: string): string {
  const value = createSessionCookieValue(userId);
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
}

export function buildSessionClearCookieHeader(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export function getSessionCookieName(): string {
  return SESSION_COOKIE;
}
