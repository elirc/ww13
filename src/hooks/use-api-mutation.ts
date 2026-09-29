/**
 * What this file does:
 * Provides a tiny client-side mutation helper for calling REST endpoints and refreshing the current page.
 * What calls it:
 * Login, grantor, and grantee action components.
 * What it calls:
 * Next router refresh plus the browser fetch API.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting each form hand-roll fetch state and error parsing until every mutation behaves slightly differently.
 */

"use client";

import { startTransition, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

interface MutationOptions {
  method?: "POST" | "PUT" | "PATCH";
  onSuccess?: (data: unknown) => void;
  refresh?: boolean;
}

export function useApiMutation() {
  const router = useRouter();
  const [isPending, startPendingTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function run(path: string, body: unknown, options?: MutationOptions) {
    setError(null);

    startPendingTransition(async () => {
      const response = await fetch(path, {
        method: options?.method ?? "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      const payload = (await response.json()) as
        | { ok: true; data: unknown }
        | { ok: false; error: { message: string } };

      if (!response.ok || !payload.ok) {
        setError(payload.ok ? "Request failed" : payload.error.message);
        return;
      }

      options?.onSuccess?.(payload.data);

      if (options?.refresh !== false) {
        startTransition(() => {
          router.refresh();
        });
      }
    });
  }

  return {
    error,
    isPending,
    run,
  };
}
