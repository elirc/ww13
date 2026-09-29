/**
 * What this file does:
 * Provides lightweight validation helpers that emulate a schema boundary without extra packages.
 * What calls it:
 * Feature-specific validation modules in `src/lib/validation`.
 * What it calls:
 * `src/lib/http/api-errors.ts` for structured failures.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Parsing request bodies inline in route handlers, which scatters the real input contract across the codebase.
 */

import { ValidationError } from "@/lib/http/api-errors";

type PlainRecord = Record<string, unknown>;

export function ensureObject(input: unknown, message: string): PlainRecord {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new ValidationError(message);
  }

  return input as PlainRecord;
}

export function requireString(record: PlainRecord, key: string, label: string): string {
  const value = record[key];
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError(`${label} is required`, { field: key });
  }

  return value.trim();
}

export function optionalString(record: PlainRecord, key: string): string | null {
  const value = record[key];
  if (value === undefined || value === null || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    throw new ValidationError(`${key} must be a string`, { field: key });
  }

  return value.trim();
}

export function requireNumber(record: PlainRecord, key: string, label: string): number {
  const value = record[key];
  const parsed =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : Number.NaN;

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new ValidationError(`${label} must be a positive number`, { field: key });
  }

  return parsed;
}

export function requireDateString(record: PlainRecord, key: string, label: string): string {
  const value = requireString(record, key, label);
  if (Number.isNaN(Date.parse(value))) {
    throw new ValidationError(`${label} must be a valid date`, { field: key });
  }

  return value;
}

export function requireArray(record: PlainRecord, key: string, label: string): unknown[] {
  const value = record[key];
  if (!Array.isArray(value) || value.length === 0) {
    throw new ValidationError(`${label} must contain at least one item`, { field: key });
  }

  return value;
}

export function requireEnum<T extends string>(
  record: PlainRecord,
  key: string,
  label: string,
  allowedValues: readonly T[],
): T {
  const value = requireString(record, key, label);
  if (!allowedValues.includes(value as T)) {
    throw new ValidationError(`${label} must be one of ${allowedValues.join(", ")}`, {
      field: key,
    });
  }

  return value as T;
}
