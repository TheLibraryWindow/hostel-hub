"use client";

import { useActionState } from "react";
import Link from "next/link";
import {
  authenticateGuest,
  type GuestAccessState,
} from "@/lib/guest-actions";
import { DEMO_HOSTEL_CODE, DEMO_STAY_PIN } from "@/data/demo/credentials";

const initial: GuestAccessState = {};

function FieldIcon({ kind }: { kind: "hostel" | "pin" }) {
  const common = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  if (kind === "hostel") {
    return (
      <svg {...common}>
        <path d="M4 20V9.5L12 4l8 5.5V20" />
        <path d="M9 20v-6h6v6" />
        <path d="M9 11h.01M15 11h.01M12 11h.01" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </svg>
  );
}

export function GuestAccessForm({
  initialHostelCode,
  initialPin,
}: {
  /** Prefill from QR / invite link (`?code=`). */
  initialHostelCode?: string;
  initialPin?: string;
}) {
  const [state, action, pending] = useActionState(authenticateGuest, initial);
  const hostelDefault = initialHostelCode?.trim() || DEMO_HOSTEL_CODE;
  const pinDefault =
    initialPin?.trim() ||
    (initialHostelCode?.trim() ? "" : DEMO_STAY_PIN);

  return (
    <form action={action} className="guest-access__form mt-7 space-y-5">
      <div
        className="guest-access__demo"
        role="note"
        aria-label="Demo credentials"
      >
        <span className="guest-access__demo-icon" aria-hidden>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M9 18h6" />
            <path d="M10 21h4" />
            <path d="M12 3a6 6 0 0 1 4.5 9.9c-.7.7-1.1 1.5-1.2 2.6H8.7c-.1-1.1-.5-1.9-1.2-2.6A6 6 0 0 1 12 3Z" />
          </svg>
        </span>
        <span className="guest-access__demo-label">Demo</span>
        <code className="guest-access__demo-code">{DEMO_HOSTEL_CODE}</code>
        <span className="guest-access__demo-sep" aria-hidden>
          ·
        </span>
        <code className="guest-access__demo-code">{DEMO_STAY_PIN}</code>
      </div>

      <div>
        <label htmlFor="hostelCode" className="guest-access__label">
          <FieldIcon kind="hostel" />
          Hostel code
        </label>
        <input
          id="hostelCode"
          name="hostelCode"
          autoComplete="off"
          spellCheck={false}
          defaultValue={hostelDefault}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body text-text-primary shadow-soft placeholder:text-text-muted focus:border-accent-primary"
          placeholder="e.g. GARDEN-MAD"
          required
        />
      </div>

      <div>
        <label htmlFor="pin" className="guest-access__label">
          <FieldIcon kind="pin" />
          Stay PIN
        </label>
        <input
          id="pin"
          name="pin"
          inputMode="numeric"
          pattern="[0-9]{6}"
          maxLength={6}
          autoComplete="one-time-code"
          defaultValue={pinDefault}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-4 py-3.5 type-body tracking-[0.35em] text-text-primary shadow-soft placeholder:tracking-normal placeholder:text-text-muted focus:border-accent-primary"
          placeholder="••••••"
          required
        />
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
        className="guest-access__submit w-full rounded-full bg-accent-primary px-5 py-3.5 text-base font-medium text-text-on-accent transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
      >
        <span className="guest-access__submit-icon" aria-hidden>
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M14 3h5v5" />
            <path d="M19 3 10 12" />
            <path d="M12 6H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
        </span>
        {pending ? "Opening…" : "Enter stay"}
      </button>

      <p className="type-caption text-center">
        <Link href="/" className="underline underline-offset-2">
          Back to HostelHub
        </Link>
      </p>
    </form>
  );
}
