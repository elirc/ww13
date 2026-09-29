/**
 * What this file does:
 * Validates login requests before authentication logic runs.
 * What calls it:
 * `src/app/api/auth/login/route.ts`.
 * What it calls:
 * Shared primitives from `src/lib/validation/base.ts`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting the auth service parse raw request bodies, which makes credential validation harder to test in isolation.
 */

import { ensureObject, requireString } from "@/lib/validation/base";

export interface LoginInput {
  email: string;
  password: string;
}

export function parseLoginInput(input: unknown): LoginInput {
  const record = ensureObject(input, "Login payload must be an object");

  return {
    email: requireString(record, "email", "Email").toLowerCase(),
    password: requireString(record, "password", "Password"),
  };
}
