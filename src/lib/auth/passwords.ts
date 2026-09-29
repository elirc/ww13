/**
 * What this file does:
 * Encapsulates password hashing and comparison for the demo credential flow.
 * What calls it:
 * `src/lib/db/seed-data.ts` when preparing demo users and `src/services/authService.ts` during login.
 * What it calls:
 * Node's built-in crypto primitives.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Comparing raw passwords directly or storing unhashed demo credentials because the project is "only local."
 */

import { scryptSync, timingSafeEqual } from "node:crypto";

export function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 32).toString("hex");
}

export function verifyPassword(
  password: string,
  salt: string,
  expectedHash: string,
): boolean {
  const actualBuffer = Buffer.from(hashPassword(password, salt), "hex");
  const expectedBuffer = Buffer.from(expectedHash, "hex");

  if (actualBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return timingSafeEqual(actualBuffer, expectedBuffer);
}
