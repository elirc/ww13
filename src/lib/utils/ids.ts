/**
 * What this file does:
 * Creates stable-looking record identifiers for the in-memory data store.
 * What calls it:
 * Repositories call this when inserting new records.
 * What it calls:
 * It only uses built-in time and random utilities.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Generating IDs in route handlers instead of the persistence layer, which makes repository behavior inconsistent.
 */

export function createId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${randomPart}`;
}
