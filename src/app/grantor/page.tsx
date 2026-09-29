/**
 * What this file does:
 * Loads the grantor dashboard on the server and protects the portal by role before rendering.
 * What calls it:
 * Next.js app router for `/grantor`.
 * What it calls:
 * Request-context guards, dashboard aggregation, and the shared app shell.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Trusting a client-side redirect for role protection instead of rejecting at the server render boundary.
 */

import { redirect } from "next/navigation";

import { GrantorPortal } from "@/components/grantor/grantor-portal";
import { AppShell } from "@/components/layout/app-shell";
import { getPageRequestContext } from "@/lib/auth/page-context";
import { assertGrantorPortalAccess } from "@/lib/auth/request-context";
import { getGrantorDashboard } from "@/services/dashboardService";

export default async function GrantorPage() {
  const maybeContext = await getPageRequestContext();
  if (!maybeContext) {
    redirect("/login");
  }

  const context = maybeContext;
  assertGrantorPortalAccess(context);
  const dashboard = getGrantorDashboard(context);

  return (
    <AppShell
      organizationName={context.organization.name}
      portal="grantor"
      userName={context.user.name}
    >
      <GrantorPortal {...dashboard} />
    </AppShell>
  );
}
