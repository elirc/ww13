/**
 * What this file does:
 * Collects demo credentials and creates an authenticated session via the login API.
 * What calls it:
 * `src/app/login/page.tsx`.
 * What it calls:
 * `src/hooks/use-api-mutation.ts` and Next router navigation.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Navigating optimistically before the cookie is set, which creates flaky auth behavior on refresh.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useApiMutation } from "@/hooks/use-api-mutation";

interface DemoCredential {
  label: string;
  email: string;
  password: string;
}

export function LoginForm({ demoCredentials }: { demoCredentials: DemoCredential[] }) {
  const router = useRouter();
  const { error, isPending, run } = useApiMutation();
  const [form, setForm] = useState({
    email: demoCredentials[0]?.email ?? "",
    password: demoCredentials[0]?.password ?? "",
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-orange-600">
            Demo Sign In
          </p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">
            Learn the grant lifecycle from the inside of the codebase
          </h1>
          <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
            This build is intentionally dependency-light, but the architecture still mirrors a real
            CRUD product: explicit auth, route-level validation, service-layer rules, repository
            boundaries, audit events, and dual-role portals.
          </p>
        </div>
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();

            await run("/api/auth/login", form, {
              refresh: false,
              onSuccess: (data) => {
                const result = data as { portal: "grantor" | "grantee" };
                router.push(result.portal === "grantor" ? "/grantor" : "/grantee");
                router.refresh();
              },
            });
          }}
        >
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Email</span>
            <input
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm outline-none ring-0 transition focus:border-slate-900"
              onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
              value={form.email}
            />
          </label>
          <label className="block">
            <span className="mb-2 block text-sm font-medium text-slate-700">Password</span>
            <input
              className="w-full rounded-2xl border border-slate-300 px-4 py-3 text-sm outline-none ring-0 transition focus:border-slate-900"
              onChange={(event) =>
                setForm((current) => ({ ...current, password: event.target.value }))
              }
              type="password"
              value={form.password}
            />
          </label>
          {error ? <p className="text-sm font-medium text-rose-600">{error}</p> : null}
          <button
            className="rounded-full bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isPending}
            type="submit"
          >
            {isPending ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
      <div className="rounded-[2rem] border border-slate-200 bg-slate-950 p-8 text-white shadow-sm">
        <h2 className="text-xl font-semibold">Demo accounts</h2>
        <p className="mt-3 text-sm leading-6 text-slate-300">
          Pick a persona and use it to trace how the same domain behaves differently under grantor
          and grantee permissions.
        </p>
        <div className="mt-6 space-y-3">
          {demoCredentials.map((credential) => (
            <button
              className="w-full rounded-2xl border border-white/10 bg-white/5 p-4 text-left transition hover:border-white/30 hover:bg-white/10"
              key={credential.email}
              onClick={() => setForm({ email: credential.email, password: credential.password })}
              type="button"
            >
              <div className="text-sm font-semibold">{credential.label}</div>
              <div className="mt-1 text-xs text-slate-300">{credential.email}</div>
              <div className="mt-2 text-xs text-orange-300">{credential.password}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
