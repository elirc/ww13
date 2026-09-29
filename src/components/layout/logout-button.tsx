/**
 * What this file does:
 * Logs the current user out through the REST API and returns them to the login screen.
 * What calls it:
 * `src/components/layout/app-shell.tsx`.
 * What it calls:
 * The logout route and Next router navigation.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Clearing only local UI state and forgetting the server cookie, which leaves protected routes accessible.
 */

"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  return (
    <button
      className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.push("/login");
        router.refresh();
      }}
      type="button"
    >
      Log out
    </button>
  );
}
