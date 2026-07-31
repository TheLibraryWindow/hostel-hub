"use client";

import { useActionState } from "react";
import {
  reportGuestFault,
  type GuestFormState,
} from "@/lib/guest-actions";

const initial: GuestFormState = {};

/** Compact guest-side fault report → staff House queue. */
export function GuestReportIssueForm({
  roomLabel,
}: {
  roomLabel?: string;
}) {
  const [state, action, pending] = useActionState(reportGuestFault, initial);

  return (
    <section
      className="guest-report animate-fade-rise"
      aria-labelledby="guest-report-title"
    >
      <header className="guest-report__head">
        <p id="guest-report-title" className="type-label text-text-muted">
          Something broken?
        </p>
        <p className="mt-1 type-body-sm text-text-secondary">
          Tell reception — it lands on the staff House queue.
        </p>
      </header>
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
    </section>
  );
}
