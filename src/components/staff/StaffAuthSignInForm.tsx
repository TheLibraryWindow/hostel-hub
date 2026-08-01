"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  staffCredentialsSignIn,
  type StaffSignInState,
} from "@/lib/auth-actions";

const initial: StaffSignInState = {};

export function StaffAuthSignInForm({
  disabled = false,
}: {
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(
    staffCredentialsSignIn,
    initial,
  );

  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label htmlFor="email" className="type-label text-text-secondary">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          defaultValue="owner@garden.demo"
          required
          disabled={disabled}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body text-text-primary shadow-soft focus:border-accent-primary disabled:opacity-60"
        />
      </div>
      <div>
        <label htmlFor="password" className="type-label text-text-secondary">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          defaultValue="garden-owner-demo"
          required
          disabled={disabled}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body text-text-primary shadow-soft focus:border-accent-primary disabled:opacity-60"
        />
        <p className="mt-2 type-caption">
          Seeded demo: owner@garden.demo · garden-owner-demo (Postgres / Auth.js)
        </p>
      </div>

      {state.error ? (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] bg-error-soft px-4 py-3 type-body-sm text-error"
        >
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending || disabled}
        className="staff-ops__primary staff-ops__primary--block staff-ops__primary--lg disabled:opacity-60"
      >
        {pending
          ? "Signing in…"
          : disabled
            ? "Database not configured"
            : "Sign in with email"}
      </button>

      <p className="type-caption text-center text-text-muted">
        Prefer the PIN desk demo?{" "}
        <Link href="/staff/access" className="underline underline-offset-2">
          Open with hostel code + PIN
        </Link>
      </p>
    </form>
  );
}
