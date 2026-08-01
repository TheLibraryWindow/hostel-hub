import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { StaffAuthSignInForm } from "@/components/staff/StaffAuthSignInForm";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { isPostgresTenancyEnabled } from "@/lib/flags";

export const metadata: Metadata = {
  title: "Staff sign in",
};

export default async function StaffSignInPage() {
  const session = await auth();
  if (session?.user?.id) {
    redirect("/staff");
  }

  const postgresReady = isPostgresTenancyEnabled();

  return (
    <StaffPageShell showNav={false}>
      <main className="staff-ops__main staff-ops__main--narrow">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Auth.js · Phase 0</p>
          <h1 className="staff-page-title">Staff account sign in</h1>
          <p className="staff-lead">
            Multi-tenant staff login backed by Postgres memberships. PIN desk
            demo stays at access for live-db dual-run.
          </p>
          {!postgresReady ? (
            <p
              className="mt-4 rounded-[var(--radius-md)] bg-error-soft px-4 py-3 type-body-sm text-error"
              role="status"
            >
              DATABASE_URL is not set. Add a Neon or local Postgres URL to{" "}
              <code>.env</code>, then run <code>npm run db:migrate</code> and{" "}
              <code>npm run db:seed</code>.
            </p>
          ) : (
            <p className="mt-4 type-caption text-text-muted">
              Database URL is configured. Seeded demo: owner@garden.demo /
              garden-owner-demo
            </p>
          )}
        </header>
        <StaffAuthSignInForm disabled={!postgresReady} />
      </main>
    </StaffPageShell>
  );
}
