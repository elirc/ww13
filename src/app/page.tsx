/**
 * What this file does:
 * Serves as the public landing page and redirects authenticated users into the correct portal.
 * What calls it:
 * Next.js app router when a user hits `/`.
 * What it calls:
 * `src/lib/auth/request-context.ts` and Next navigation helpers.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Rendering portal navigation to unauthenticated users instead of making the redirect decision on the server.
 */

import Link from "next/link";
import { redirect } from "next/navigation";

import { getPageRequestContext } from "@/lib/auth/page-context";

export default async function HomePage() {
  const context = await getPageRequestContext();

  if (context) {
    redirect(context.user.role.startsWith("GRANTOR") || context.user.role === "PLATFORM_ADMIN" ? "/grantor" : "/grantee");
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,146,60,0.18),_transparent_35%),radial-gradient(circle_at_top_right,_rgba(20,184,166,0.18),_transparent_35%),linear-gradient(180deg,_#fff7ed,_#eff6ff)]">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center gap-16 px-6 py-12 lg:px-10">
        <section className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-orange-600">
              Grant Lifecycle Platform
            </p>
            <h1 className="mt-5 max-w-3xl text-5xl font-semibold tracking-tight text-slate-950 sm:text-6xl">
              Build and study a realistic backend-first grant system without drowning in scaffolding.
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
              This project models the workflow used by grantors and grantees to manage opportunities,
              applications, awards, budgets, reporting periods, compliance, subawards, document
              attachments, and closeout. The code is intentionally organized around service and
              repository boundaries so you can trace how stronger engineers keep business logic out of
              React files.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                className="rounded-full bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
                href="/login"
              >
                Enter demo
              </Link>
              <a
                className="rounded-full border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-900 hover:text-slate-900"
                href="#architecture"
              >
                See architecture
              </a>
            </div>
          </div>
          <div className="rounded-[2rem] border border-slate-200 bg-white/90 p-8 shadow-sm backdrop-blur">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-3xl border border-orange-200 bg-orange-50 p-5">
                <div className="text-sm font-semibold text-slate-900">Grantor portal</div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Create opportunities, review applications, issue awards, manage budgets, approve
                  reports, and close out grants.
                </p>
              </div>
              <div className="rounded-3xl border border-teal-200 bg-teal-50 p-5">
                <div className="text-sm font-semibold text-slate-900">Grantee portal</div>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Discover opportunities, build applications, track awards, satisfy compliance, and
                  submit expenditure reports.
                </p>
              </div>
            </div>
            <div className="mt-6 rounded-3xl border border-slate-200 bg-slate-950 p-6 text-white">
              <div className="text-sm font-semibold uppercase tracking-[0.25em] text-orange-300">
                Architectural choices
              </div>
              <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-300">
                <li>Explicit auth and permission checks happen before services run.</li>
                <li>Validation modules own request shapes so routes stay thin.</li>
                <li>Services own workflow transitions like submit, award, approve, and closeout.</li>
                <li>Repositories isolate data access so Prisma can replace the in-memory store later.</li>
              </ul>
            </div>
          </div>
        </section>
        <section className="grid gap-6 md:grid-cols-3" id="architecture">
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-950">Why no multi-tenancy in v1?</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              The product spans cross-organization workflows, so this build keeps org ownership explicit
              instead of forcing every record through a single tenant shape that would blur the learning
              goal.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-950">Why no extra packages?</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              You asked for a learning-first build without more installs, so the app demonstrates the
              architecture using built-in TypeScript, Node crypto, REST routes, and in-memory repositories.
            </p>
          </div>
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-950">What still feels production-like?</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">
              Service-layer state transitions, audit trails, authorization boundaries, request validation,
              and code-anchored docs all mirror the concerns of a real grant platform.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
