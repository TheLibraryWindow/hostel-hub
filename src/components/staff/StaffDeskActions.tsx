"use client";

import { useActionState } from "react";
import type { HouseInfoCard } from "@/lib/types";
import {
  authoriseGuestCheckIn,
  createStaffAnnouncement,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

/** Desk check-in — unlocks the guest app for a pending arrival. */
export function StaffCheckInButton({ stayId }: { stayId: string }) {
  const [state, action, pending] = useActionState(
    authoriseGuestCheckIn,
    initial,
  );

  return (
    <form action={action} className="staff-desk__checkin">
      <input type="hidden" name="stayId" value={stayId} />
      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary staff-desk__checkin-btn"
      >
        {pending ? "Checking in…" : "Check in"}
      </button>
      {state.error ? (
        <span className="type-caption text-error" role="alert">
          {state.error}
        </span>
      ) : null}
      {state.success ? (
        <span className="type-caption text-success" role="status">
          {state.pin ? (
            <>
              PIN <code className="staff-desk__pin">{state.pin}</code>
            </>
          ) : (
            "Unlocked"
          )}
        </span>
      ) : null}
    </form>
  );
}

/** Compact notice publisher for the overview desk. */
export function StaffQuickAnnounceForm({
  infoCards = [],
  defaultInfoCardId = "info_kitchen",
}: {
  infoCards?: HouseInfoCard[];
  defaultInfoCardId?: string;
}) {
  const [state, action, pending] = useActionState(
    createStaffAnnouncement,
    initial,
  );

  return (
    <form action={action} className="staff-desk__announce">
      <div>
        <label htmlFor="desk-notice-title" className="type-label text-text-muted">
          Title
        </label>
        <input
          id="desk-notice-title"
          name="title"
          defaultValue="Kitchen closes early tonight"
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          required
        />
      </div>
      <div>
        <label
          htmlFor="desk-notice-message"
          className="type-label text-text-muted"
        >
          Message
        </label>
        <textarea
          id="desk-notice-message"
          name="message"
          rows={3}
          defaultValue="We're closing the courtyard kitchen at 21:00 for a deep clean. Hot drinks still available at reception."
          className="mt-2 w-full resize-y rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          required
        />
      </div>
      <div>
        <label htmlFor="desk-info-card" className="type-label text-text-muted">
          Open Info card
        </label>
        <select
          id="desk-info-card"
          name="infoCardId"
          defaultValue={
            infoCards.some((c) => c.id === defaultInfoCardId)
              ? defaultInfoCardId
              : ""
          }
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
        >
          <option value="">House guide (all cards)</option>
          {infoCards.map((card) => (
            <option key={card.id} value={card.id}>
              {card.title}
            </option>
          ))}
        </select>
      </div>
      {state.error ? (
        <p className="type-body-sm text-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="type-body-sm text-success" role="status">
          {state.success}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary staff-ops__primary--block"
      >
        {pending ? "Publishing…" : "Post to guest House"}
      </button>
    </form>
  );
}
