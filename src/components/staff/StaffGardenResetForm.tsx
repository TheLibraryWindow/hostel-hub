"use client";

import { useActionState } from "react";
import { resetGardenDemo } from "@/lib/demo-reset-actions";
import type { StaffFormState } from "@/lib/staff-actions";

const initial: StaffFormState = {};

/** Owner-only one-click cold-pitch reset for The Garden Hostel. */
export function StaffGardenResetForm() {
  const [state, action, pending] = useActionState(resetGardenDemo, initial);

  return (
    <form action={action} className="staff-garden-reset">
      <p className="type-caption" style={{ marginBottom: "0.75rem" }}>
        Restores Garden demo stays, travellers, and sample arrivals for a cold
        pitch. House ops content is also re-seeded. Does not replace the sales
        walkthrough Replay control.
      </p>
      <button
        type="submit"
        className="staff-ops__ghost"
        disabled={pending}
        data-tour="garden-demo-reset"
      >
        {pending ? "Resetting…" : "Reset Garden demo"}
      </button>
      {state.error ? (
        <p className="staff-form-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="staff-form-success" role="status">
          {state.success}
        </p>
      ) : null}
    </form>
  );
}
