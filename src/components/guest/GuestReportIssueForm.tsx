"use client";

import { useActionState } from "react";
import {
  reportGuestFault,
  type GuestFormState,
} from "@/lib/guest-actions";

const initial: GuestFormState = {};

/** Compact guest-side fault report → staff House queue. Collapsed until opened. */
export function GuestReportIssueForm({
  roomLabel,
}: {
  roomLabel?: string;
}) {
  const [state, action, pending] = useActionState(reportGuestFault, initial);

  return (
    <section className="guest-report animate-fade-rise">
      <details className="guest-report__details">
        <summary className="guest-report__summary">
          <span id="guest-report-title" className="type-label text-text-muted">
            Something broken?
          </span>
          <span className="mt-1 block type-body-sm text-text-secondary">
            Tell reception — it lands on the staff House queue.
          </span>
        </summary>
        <form action={action} className="guest-report__form">
          <label htmlFor="guest-fault-title" className="sr-only">
            What’s wrong
          </label>
          <input
            id="guest-fault-title"
            name="title"
            required
            placeholder="e.g. Shower won’t drain"
            className="guest-report__input"
          />
          <label htmlFor="guest-fault-detail" className="sr-only">
            Detail
          </label>
          <textarea
            id="guest-fault-detail"
            name="detail"
            rows={2}
            required
            placeholder="A sentence or two for the desk."
            className="guest-report__input guest-report__textarea"
          />
          <input
            type="hidden"
            name="location"
            value={roomLabel ? `${roomLabel}` : "Guest room"}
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
            {pending ? "Sending…" : "Report to reception"}
          </button>
        </form>
      </details>
    </section>
  );
}
