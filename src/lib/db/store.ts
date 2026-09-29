/**
 * What this file does:
 * Owns the mutable in-memory data store used by the repository layer.
 * What calls it:
 * Repository modules call `readStore`, `mutateStore`, and tests call `resetStore`.
 * What it calls:
 * `src/lib/db/seed-data.ts` for the initial dataset.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Mutating seed data directly instead of cloning it, which makes tests order-dependent.
 */

import { seedData } from "@/lib/db/seed-data";
import type { DatabaseState } from "@/types/domain";

let runtimeStore: DatabaseState = structuredClone(seedData);

export function readStore(): DatabaseState {
  return runtimeStore;
}

export function mutateStore<T>(callback: (state: DatabaseState) => T): T {
  return callback(runtimeStore);
}

export function resetStore(): void {
  runtimeStore = structuredClone(seedData);
}
