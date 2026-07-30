"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  authenticateStaff,
  type StaffAccessState,
} from "@/lib/staff-actions";
import { DEMO_HOSTEL_CODE, DEMO_STAFF_PIN } from "@/data/demo/credentials";

const initial: StaffAccessState = {};

export function StaffAccessForm() {
  const [state, action, pending] = useActionState(authenticateStaff, initial);

  return (
    <form action={action} className="mt-8 space-y-5">
      <div>
        <label htmlFor="hostelCode" className="type-label text-text-secondary">
          Hostel code
        </label>
        <input
          id="hostelCode"
          name="hostelCode"
          autoComplete="off"
          spellCheck={false}
          defaultValue={DEMO_HOSTEL_CODE}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body text-text-primary shadow-soft focus:border-accent-primary"
          required
        />
      </div>

      <div>
        <label htmlFor="pin" className="type-label text-text-secondary">
          Staff PIN
        </label>
        <input
          id="pin"
          name="pin"
          inputMode="numeric"
          defaultValue={DEMO_STAFF_PIN}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body tracking-[0.2em] text-text-primary shadow-soft focus:border-accent-primary"
          required
        />
        <p className="mt-2 type-caption">
          Demo reception access only — not a production staff login.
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
        disabled={pending}
        className="w-full rounded-full bg-surface-inverse px-5 py-3.5 text-base font-medium text-text-inverse disabled:opacity-60"
      >
        {pending ? "Opening…" : "Open control center"}
      </button>

      <p className="type-caption text-center">
        <Link href="/" className="underline underline-offset-2">
          Back to HostelHub
        </Link>
      </p>
    </form>
  );
}
