/**
 * What this file does:
 * Loads the grantee dashboard on the server and rejects users without grantee portal access.
 * What calls it:
 * Next.js app router for `/grantee`.
 * What it calls:
 * Request-context guards, dashboard aggregation, and the shared app shell.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Reusing the grantor dashboard loader and forgetting that the grantee view needs differently scoped data.
 */

import { redirect } from "next/navigation";

import { GranteePortal } from "@/components/grantee/grantee-portal";
import { AppShell } from "@/components/layout/app-shell";
import { getPageRequestContext } from "@/lib/auth/page-context";
import { assertGranteePortalAccess } from "@/lib/auth/request-context";
import { getGranteeDashboard } from "@/services/dashboardService";

export default async function GranteePage() {
  const maybeContext = await getPageRequestContext();
  if (!maybeContext) {
    redirect("/login");
  }

  const context = maybeContext;
  assertGranteePortalAccess(context);
  const dashboard = getGranteeDashboard(context);

  return (
    <AppShell
      organizationName={context.organization.name}
      portal="grantee"
      userName={context.user.name}
    >
      <GranteePortal {...dashboard} />
    </AppShell>
  );
}
