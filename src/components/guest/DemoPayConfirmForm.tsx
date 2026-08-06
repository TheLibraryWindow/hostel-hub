"use client";

import { useActionState } from "react";
import {
  confirmDemoStayPayment,
  type GuestPayState,
} from "@/lib/guest-payment-actions";

const initial: GuestPayState = {};

export function DemoPayConfirmForm({
  stayId,
  amountDue,
}: {
  stayId: string;
  amountDue: number;
}) {
  const [state, action, pending] = useActionState(
    confirmDemoStayPayment,
    initial,
  );

  return (
    <form action={action} className="guest-pay__form space-y-4">
      <input type="hidden" name="stayId" value={stayId} />
      <button
        type="submit"
        disabled={pending}
        className="guest-pay__submit w-full rounded-[var(--radius-control)] bg-accent-primary px-5 py-3.5 text-base font-semibold text-text-on-accent transition-colors hover:bg-accent-primary-hover disabled:opacity-60"
      >
        {pending
          ? "Confirming…"
          : `Mark €${amountDue.toFixed(2)} as paid`}
      </button>
      <p className="type-caption text-text-muted text-center">
        Demo only — no card is charged. With Stripe keys set, guests pay on
        Stripe Checkout instead.
      </p>
      {state.error ? (
        <p className="type-body-sm text-error" role="alert">
          {state.error}
        </p>
      ) : null}
    </form>
  );
}
