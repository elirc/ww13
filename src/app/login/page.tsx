/**
 * What this file does:
 * Renders the demo login experience and exposes the seeded accounts for exploration.
 * What calls it:
 * Next.js app router for `/login`.
 * What it calls:
 * `src/components/auth/login-form.tsx` and the seeded credential list.
 * One thing a junior engineer would likely get wrong when writing something similar:
 * Duplicating the demo account list inside the component instead of sourcing it from the same seed module as auth.
 */

import { redirect } from "next/navigation";

import { LoginForm } from "@/components/auth/login-form";
import { getPageRequestContext } from "@/lib/auth/page-context";
import { demoCredentials } from "@/lib/db/seed-data";

export default async function LoginPage() {
  const context = await getPageRequestContext();
  if (context) {
    redirect(context.user.role.startsWith("GRANTOR") || context.user.role === "PLATFORM_ADMIN" ? "/grantor" : "/grantee");
  }

  return (
    <main className="min-h-screen bg-[linear-gradient(180deg,_#fff7ed,_#f8fafc)] px-6 py-10 lg:px-10">
      <div className="mx-auto max-w-6xl">
        <LoginForm demoCredentials={[...demoCredentials]} />
      </div>
    </main>
  );
}
