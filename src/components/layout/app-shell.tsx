/**
 * What this file does:
 * Provides the shared portal frame used by both the grantor and grantee experiences.
 * What calls it:
 * `src/app/grantor/page.tsx` and `src/app/grantee/page.tsx`.
 * What it calls:
 * `src/components/layout/logout-button.tsx`.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Letting each page reimplement its own navigation and header, which makes role context easy to lose.
 */

import type { ReactNode } from "react";
import Link from "next/link";

import { LogoutButton } from "@/components/layout/logout-button";

export function AppShell(props: {
  portal: "grantor" | "grantee";
  organizationName: string;
  userName: string;
  children: ReactNode;
}) {
  const accent = props.portal === "grantor" ? "bg-orange-500" : "bg-teal-500";

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,146,60,0.18),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(20,184,166,0.18),_transparent_35%),linear-gradient(180deg,_#f8fafc,_#eef2ff)]">
      <div className="mx-auto flex min-h-screen w-full max-w-7xl flex-col gap-8 px-6 py-8 lg:px-10">
        <header className="rounded-[2rem] border border-slate-200 bg-white/90 p-5 shadow-sm backdrop-blur">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-3">
                <span className={`h-3 w-3 rounded-full ${accent}`} />
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-500">
                  {props.portal} portal
                </span>
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-950">
                FluxGrant Learning Platform
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                Signed in as {props.userName} at {props.organizationName}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
                href="/"
              >
                Home
              </Link>
              <LogoutButton />
            </div>
          </div>
        </header>
        {props.children}
      </div>
    </div>
  );
}
