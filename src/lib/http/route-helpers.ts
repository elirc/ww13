/**
 * What this file does:
 * Wraps route handlers so they return consistent JSON responses and error shapes.
 * What calls it:
 * Every API route handler under `src/app/api`.
 * What it calls:
 * `src/lib/http/api-errors.ts` and Next's `NextResponse`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Repeating try/catch blocks in every route and slowly drifting to inconsistent error payloads.
 */

import { NextResponse } from "next/server";

import { ApiError } from "@/lib/http/api-errors";

export interface JsonSuccess<T> {
  ok: true;
  data: T;
}

export interface JsonFailure {
  ok: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse<JsonSuccess<T>> {
  return NextResponse.json({ ok: true, data }, init);
}

export function jsonError(error: unknown): NextResponse<JsonFailure> {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { ok: false, error: { code: error.code, message: error.message, details: error.details } },
      { status: error.statusCode },
    );
  }

  console.error(error);

  return NextResponse.json(
    { ok: false, error: { code: "INTERNAL_SERVER_ERROR", message: "Something went wrong while processing the request" } },
    { status: 500 },
  );
}

export async function handleRoute<T>(
  callback: () => Promise<NextResponse<JsonSuccess<T>>>,
): Promise<NextResponse<JsonSuccess<T> | JsonFailure>> {
  try {
    return await callback();
  } catch (error) {
    return jsonError(error);
  }
}
