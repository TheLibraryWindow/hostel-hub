"use client";

import { useActionState } from "react";
import type { Hostel } from "@/lib/types";
import {
  restoreGardenHostelSetup,
  saveHostelProfile,
  startBlankHostelSetup,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

function Field({
  name,
  label,
  defaultValue,
  multiline = false,
  hint,
}: {
  name: string;
  label: string;
  defaultValue: string;
  multiline?: boolean;
  hint?: string;
}) {
  const className =
    "mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm";
  return (
    <div>
      <label htmlFor={name} className="type-label text-text-muted">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={name}
          name={name}
          rows={3}
          defaultValue={defaultValue}
          className={`${className} resize-y`}
        />
      ) : (
        <input id={name} name={name} defaultValue={defaultValue} className={className} />
      )}
      {hint ? <p className="mt-1 type-caption text-text-muted">{hint}</p> : null}
    </div>
  );
}

function SetupActions() {
  const [blankState, blankAction, blankPending] = useActionState(
    startBlankHostelSetup,
    initial,
  );
  const [restoreState, restoreAction, restorePending] = useActionState(
    restoreGardenHostelSetup,
    initial,
  );

  return (
    <div className="staff-setup__presets">
      <form action={blankAction}>
        <button
          type="submit"
          disabled={blankPending}
          className="staff-ops__ghost"
        >
          {blankPending ? "Loading…" : "Start blank hostel"}
        </button>
      </form>
      <form action={restoreAction}>
        <button
          type="submit"
          disabled={restorePending}
          className="staff-ops__ghost"
        >
          {restorePending ? "Restoring…" : "Restore Garden demo"}
        </button>
      </form>
      {blankState.success || restoreState.success ? (
        <p className="type-body-sm text-success" role="status">
          {blankState.success ?? restoreState.success}
        </p>
      ) : null}
      {blankState.error || restoreState.error ? (
        <p className="type-body-sm text-error" role="alert">
          {blankState.error ?? restoreState.error}
        </p>
      ) : null}
    </div>
  );
}

export function StaffSetupForm({ hostel }: { hostel: Hostel }) {
  const [state, action, pending] = useActionState(saveHostelProfile, initial);

  return (
    <div className="space-y-6">
      <SetupActions />

      <form action={action} className="space-y-4" key={hostel.name + hostel.address}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field name="name" label="Hostel name" defaultValue={hostel.name} />
          <Field name="city" label="City" defaultValue={hostel.city} />
          <Field
            name="neighbourhood"
            label="Neighbourhood"
            defaultValue={hostel.neighbourhood}
          />
          <Field name="country" label="Country" defaultValue={hostel.country} />
        </div>
        <Field name="address" label="Address" defaultValue={hostel.address} />
        <Field
          name="description"
          label="Short description"
          defaultValue={hostel.description}
          multiline
        />

        <h3 className="staff-title pt-2">Arrival essentials</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="wifiNetwork"
            label="Wi‑Fi network"
            defaultValue={hostel.wifiNetwork}
          />
          <Field
            name="wifiPassword"
            label="Wi‑Fi password"
            defaultValue={hostel.wifiPassword}
          />
          <Field
            name="checkInTime"
            label="Check-in time"
            defaultValue={hostel.checkInTime}
          />
          <Field
            name="checkoutTime"
            label="Check-out time"
            defaultValue={hostel.checkoutTime}
          />
          <Field
            name="receptionHours"
            label="Reception hours"
            defaultValue={hostel.receptionHours}
          />
          <Field
            name="receptionPhone"
            label="Reception phone"
            defaultValue={hostel.receptionPhone}
          />
          <Field
            name="buildingDoorCode"
            label="Building door code"
            defaultValue={hostel.buildingDoorCode ?? ""}
          />
          <Field
            name="roomDoorCode"
            label="Room / dorm code"
            defaultValue={hostel.roomDoorCode ?? ""}
          />
        </div>
        <Field
          name="keyInstructions"
          label="Key / entry instructions"
          defaultValue={hostel.keyInstructions}
          multiline
        />
        <Field
          name="entryNotes"
          label="Late arrival notes"
          defaultValue={hostel.entryNotes}
          multiline
        />
        <Field
          name="emergencyContact"
          label="Emergency contact"
          defaultValue={hostel.emergencyContact}
        />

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
          className="rounded-full bg-accent-primary px-5 py-3 type-body-sm font-medium text-text-on-accent hover:bg-accent-primary-hover disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save hostel profile"}
        </button>
      </form>
    </div>
  );
}
