"use client";

import { useActionState } from "react";
import {
  startGuestStayPayment,
  type GuestPayState,
} from "@/lib/guest-payment-actions";

const initial: GuestPayState = {};

export function GuestPayNowButton({
  stayId,
  amountDue,
}: {
  stayId: string;
  amountDue: number;
}) {
  const [state, action, pending] = useActionState(
    startGuestStayPayment,
    initial,
  );

  return (
    <div className="house-checkin__pay" data-tour="house-pay">
      <form action={action}>
        <input type="hidden" name="stayId" value={stayId} />
        <button
          type="submit"
          disabled={pending || amountDue <= 0}
          className="house-checkin__pay-btn"
        >
          {pending ? "Opening payment…" : `Pay €${amountDue.toFixed(2)} now`}
        </button>
      </form>
      {state.error ? (
        <p className="house-checkin__hint house-checkin__hint--error" role="alert">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
