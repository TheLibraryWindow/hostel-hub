"use client";

import { useActionState } from "react";
import type { Hostel } from "@/lib/types";
import {
  createStaffAnnouncement,
  saveHouseContent,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

function Field({
  name,
  label,
  defaultValue,
  multiline = false,
}: {
  name: string;
  label: string;
  defaultValue: string;
  multiline?: boolean;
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
    </div>
  );
}

export function HouseContentForm({ hostel }: { hostel: Hostel }) {
  const [state, action, pending] = useActionState(saveHouseContent, initial);

  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="wifiNetwork" label="Wi-Fi network" defaultValue={hostel.wifiNetwork} />
        <Field name="wifiPassword" label="Wi-Fi password" defaultValue={hostel.wifiPassword} />
        <Field
          name="receptionHours"
          label="Reception hours"
          defaultValue={hostel.receptionHours}
        />
        <Field
          name="checkInTime"
          label="Check-in time"
          defaultValue={hostel.checkInTime}
        />
        <Field name="checkoutTime" label="Checkout time" defaultValue={hostel.checkoutTime} />
        <Field name="kitchenHours" label="Kitchen hours" defaultValue={hostel.kitchenHours} />
        <Field name="quietHours" label="Quiet hours" defaultValue={hostel.quietHours} />
      </div>
      <Field
        name="breakfastInfo"
        label="Breakfast"
        defaultValue={hostel.breakfastInfo}
        multiline
      />
      <Field name="laundryInfo" label="Laundry" defaultValue={hostel.laundryInfo} multiline />
      <Field
        name="luggageStorage"
        label="Luggage storage"
        defaultValue={hostel.luggageStorage}
        multiline
      />
      <Field name="entryNotes" label="Entry notes" defaultValue={hostel.entryNotes} multiline />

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
        {pending ? "Saving…" : "Save house content"}
      </button>
    </form>
  );
}

export function AnnouncementForm() {
  const [state, action, pending] = useActionState(createStaffAnnouncement, initial);

  return (
    <form action={action} className="space-y-4">
      <Field name="title" label="Title" defaultValue="" />
      <Field name="message" label="Message" defaultValue="" multiline />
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
        className="rounded-full bg-surface-inverse px-5 py-3 type-body-sm font-medium text-text-inverse disabled:opacity-60"
      >
        {pending ? "Publishing…" : "Publish announcement"}
      </button>
    </form>
  );
}
