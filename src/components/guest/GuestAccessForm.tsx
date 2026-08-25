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
  const hasInvitePrefill = Boolean(initialHostelCode?.trim());
  const hostelDefault = initialHostelCode?.trim() || DEMO_HOSTEL_CODE;
  const pinDefault =
    initialPin?.trim() || (hasInvitePrefill ? "" : DEMO_STAY_PIN);

  return (
    <div
      className="guest-access__stack mx-auto mt-7 w-full max-w-[16rem] space-y-6"
      data-tour="guest-access-form"
    >
      {!hasInvitePrefill ? (
        <form action={action} className="guest-access__demo-enter">
          <input type="hidden" name="hostelCode" value={DEMO_HOSTEL_CODE} />
          <input type="hidden" name="pin" value={DEMO_STAY_PIN} />
          <button
            type="submit"
            disabled={pending}
            className="guest-access__submit guest-access__submit--demo w-full rounded-[var(--radius-control)] bg-accent-primary px-4 py-2.5 text-sm font-semibold text-text-on-accent transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
          >
            {pending ? "Opening Maya's stay…" : "Open the demo stay"}
          </button>
          <p className="mt-2 text-center type-caption text-text-muted">
            Maya · The Garden Hostel Madrid · already checked in
          </p>
        </form>
      ) : null}

      <form action={action} className="guest-access__form space-y-5">
        {!hasInvitePrefill ? (
          <div className="guest-access__divider" role="separator">
            <span>Or enter a code</span>
          </div>
        ) : (
          <div
            className="guest-access__demo"
            role="note"
            aria-label="Invite link prefilled"
          >
            <span className="guest-access__demo-label">Invite</span>
            <span className="type-caption text-text-secondary">
              Hostel code ready — enter your stay PIN
            </span>
          </div>
        )}

        {!hasInvitePrefill ? (
          <div
            className="guest-access__demo"
            role="note"
            aria-label="Demo credentials"
          >
            <span className="guest-access__demo-label">Demo</span>
            <code className="guest-access__demo-code">{DEMO_HOSTEL_CODE}</code>
            <span className="guest-access__demo-sep" aria-hidden>
              ·
            </span>
            <code className="guest-access__demo-code">{DEMO_STAY_PIN}</code>
          </div>
        ) : null}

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
            className="guest-access__input mt-2 block w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-3 py-2 type-body text-text-primary shadow-soft placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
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
            className="guest-access__input guest-access__input--pin mt-2 block w-full rounded-[var(--radius-md)] border border-border bg-surface-elevated px-3 py-2 type-body tracking-[0.18em] text-text-primary shadow-soft placeholder:tracking-normal placeholder:text-text-muted focus:border-accent-primary focus:outline-none"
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
          className="guest-access__submit w-full rounded-[var(--radius-control)] border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-medium text-text-primary transition-colors hover:border-accent-primary hover:bg-surface disabled:opacity-60"
        >
          {pending ? "Opening…" : "Enter stay"}
        </button>

        <p className="type-caption text-center">
          <Link href="/" className="underline underline-offset-2">
            Back to HostelHub
          </Link>
        </p>
      </form>
    </div>
  );
}
