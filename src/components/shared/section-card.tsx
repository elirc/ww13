/**
 * What this file does:
 * Gives dashboard sections a consistent container so the portals stay legible as modules grow.
 * What calls it:
 * Grantor and grantee overview/action components.
 * What it calls:
 * React children rendering only.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Building each dashboard section as one-off markup until layout consistency becomes a maintenance problem.
 */

import type { ReactNode } from "react";

export function SectionCard(props: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-slate-900">{props.title}</h2>
        <p className="text-sm text-slate-600">{props.description}</p>
      </div>
      {props.children}
    </section>
  );
}
