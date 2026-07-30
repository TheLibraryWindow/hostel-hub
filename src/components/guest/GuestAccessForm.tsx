"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  authenticateGuest,
  type GuestAccessState,
} from "@/lib/guest-actions";
import { DEMO_HOSTEL_CODE, DEMO_STAY_PIN } from "@/data/demo/credentials";

const initial: GuestAccessState = {};

export function GuestAccessForm() {
  const [state, action, pending] = useActionState(authenticateGuest, initial);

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
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body text-text-primary shadow-soft placeholder:text-text-muted focus:border-accent-primary"
          placeholder="e.g. GARDEN-MAD"
          required
        />
      </div>

      <div>
        <label htmlFor="pin" className="type-label text-text-secondary">
          Stay PIN
        </label>
        <input
          id="pin"
          name="pin"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          defaultValue={DEMO_STAY_PIN}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body tracking-[0.35em] text-text-primary shadow-soft placeholder:tracking-normal placeholder:text-text-muted focus:border-accent-primary"
          placeholder="Six-digit PIN"
          required
        />
        <p className="mt-2 type-caption">
          Issued by reception for this stay only. Access expires after check-out.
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
        className="w-full rounded-full bg-accent-primary px-5 py-3.5 text-base font-medium text-text-on-accent transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
      >
        {pending ? "Opening your stay…" : "Enter your stay"}
      </button>

      <p className="type-caption text-center">
        Demo access is pre-filled.{" "}
        <Link href="/" className="underline underline-offset-2">
          Back to HostelHub
        </Link>
      </p>
    </form>
  );
}
