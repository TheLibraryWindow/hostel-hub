"use client";

import { useActionState } from "react";
import {
  submitGuestRequest,
  type GuestFormState,
} from "@/lib/guest-actions";

const initial: GuestFormState = {};

/** Guest House — submit a request that lands pending for desk approval. Collapsed until opened. */
export function GuestRequestForm({
  roomLabel,
}: {
  roomLabel?: string;
}) {
  const [state, action, pending] = useActionState(submitGuestRequest, initial);

  return (
    <section className="guest-report animate-fade-rise">
      <details className="guest-report__details">
        <summary className="guest-report__summary">
          <span id="guest-request-title" className="type-label text-text-muted">
            Need something from reception?
          </span>
          <span className="mt-1 block type-body-sm text-text-secondary">
            Late checkout, a room move, towels — the desk will approve or decline.
          </span>
        </summary>
        <form action={action} className="guest-report__form">
          <label htmlFor="guest-req-kind" className="sr-only">
            Request type
          </label>
          <select
            id="guest-req-kind"
            name="kind"
            defaultValue="late-checkout"
            className="guest-report__input"
          >
            <option value="late-checkout">Late checkout</option>
            <option value="room-move">Room move</option>
            <option value="extra-towels">Extra towels</option>
            <option value="other">Other</option>
          </select>
          <label htmlFor="guest-req-detail" className="sr-only">
            Detail
          </label>
          <textarea
            id="guest-req-detail"
            name="detail"
            rows={2}
            required
            placeholder="A sentence or two for the desk."
            className="guest-report__input guest-report__textarea"
          />
          <input
            type="hidden"
            name="roomLabel"
            value={roomLabel ? `${roomLabel}` : ""}
          />
          {state.error ? (
            <p className="type-caption text-error" role="alert">
              {state.error}
            </p>
          ) : null}
          {state.success ? (
            <p className="type-caption text-success" role="status">
              {state.success}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={pending}
            className="guest-report__submit"
          >
            {pending ? "Sending…" : "Send for approval"}
          </button>
        </form>
      </details>
    </section>
  );
}
