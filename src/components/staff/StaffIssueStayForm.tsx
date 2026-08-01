"use client";

import { useActionState, useMemo } from "react";
import {
  createStaffStay,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

export type FreeBedOption = {
  bedId: string;
  label: string;
};

function todayInputValue(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function StaffIssueStayForm({ beds }: { beds: FreeBedOption[] }) {
  const [state, action, pending] = useActionState(createStaffStay, initial);
  const defaults = useMemo(
    () => ({
      checkIn: todayInputValue(0),
      checkOut: todayInputValue(2),
    }),
    [],
  );

  if (beds.length === 0) {
    return (
      <p className="staff-hint">
        No free beds right now — check someone out or revoke a stay on Guests.
      </p>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div className="staff-form-grid">
        <label className="staff-field">
          <span>Guest first name</span>
          <input
            name="firstName"
            required
            minLength={2}
            placeholder="e.g. Alex"
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Bed</span>
          <select name="bedId" required className="staff-input" defaultValue={beds[0].bedId}>
            {beds.map((b) => (
              <option key={b.bedId} value={b.bedId}>
                {b.label}
              </option>
            ))}
          </select>
        </label>
        <label className="staff-field">
          <span>Check-in date</span>
          <input
            type="date"
            name="checkInDate"
            required
            defaultValue={defaults.checkIn}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Check-out date</span>
          <input
            type="date"
            name="checkOutDate"
            required
            defaultValue={defaults.checkOut}
            className="staff-input"
          />
        </label>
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
        className="staff-ops__primary disabled:opacity-60"
      >
        {pending ? "Issuing…" : "Issue stay PIN"}
      </button>
    </form>
  );
}
