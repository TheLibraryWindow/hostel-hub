"use client";

import { useActionState } from "react";
import {
  createStaffEvent,
  deleteStaffEvent,
  updateStaffEvent,
  type StaffFormState,
} from "@/lib/staff-actions";
import type { HostelEvent } from "@/lib/types";
import { StatusChip } from "@/components/ui/StatusChip";

const initial: StaffFormState = {};

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function CreateEventForm() {
  const [state, action, pending] = useActionState(createStaffEvent, initial);
  const start = new Date();
  start.setHours(20, 0, 0, 0);
  const end = new Date(start);
  end.setHours(22, 0, 0, 0);

  return (
    <form action={action} className="space-y-4">
      <div className="staff-form-grid">
        <label className="staff-field">
          <span>Title</span>
          <input name="title" required className="staff-input" placeholder="Hostel family dinner" />
        </label>
        <label className="staff-field">
          <span>Location</span>
          <input name="location" required className="staff-input" placeholder="Courtyard kitchen" />
        </label>
        <label className="staff-field">
          <span>Starts</span>
          <input
            type="datetime-local"
            name="startsAt"
            required
            defaultValue={toLocalInput(start.toISOString())}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Ends</span>
          <input
            type="datetime-local"
            name="endsAt"
            required
            defaultValue={toLocalInput(end.toISOString())}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Price (€)</span>
          <input type="number" name="price" min={0} step={1} defaultValue={0} className="staff-input" />
        </label>
        <label className="staff-field">
          <span>Capacity</span>
          <input type="number" name="capacity" min={1} defaultValue={20} className="staff-input" />
        </label>
      </div>
      <label className="staff-field">
        <span>Description</span>
        <textarea
          name="description"
          required
          rows={3}
          className="staff-input"
          placeholder="What guests should know — bring shoes, meet at reception…"
        />
      </label>
      <label className="staff-field">
        <span>Meeting point (optional)</span>
        <input name="meetingPoint" className="staff-input" placeholder="Reception at 19:45" />
      </label>
      <input type="hidden" name="categories" value="hostel" />
      <label className="staff-field staff-field--toggle">
        <span>Feature on Out</span>
        <input type="checkbox" name="featured" value="1" />
      </label>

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

      <button type="submit" disabled={pending} className="staff-ops__primary disabled:opacity-60">
        {pending ? "Publishing…" : "Publish event"}
      </button>
    </form>
  );
}

function EventRow({ event }: { event: HostelEvent }) {
  const [updateState, updateAction, updating] = useActionState(
    updateStaffEvent,
    initial,
  );
  const [deleteState, deleteAction, deleting] = useActionState(
    deleteStaffEvent,
    initial,
  );

  return (
    <li className="staff-event-row">
      <div className="staff-event-row__head">
        <div>
          <p className="type-body-sm font-medium">{event.title}</p>
          <p className="type-caption text-text-secondary">
            {new Date(event.startsAt).toLocaleString()} · {event.location}
          </p>
        </div>
        {event.featured ? <StatusChip tone="accent">Featured</StatusChip> : null}
      </div>

      <form action={updateAction} className="space-y-3 mt-3">
        <input type="hidden" name="eventId" value={event.id} />
        <div className="staff-form-grid">
          <label className="staff-field">
            <span>Title</span>
            <input name="title" defaultValue={event.title} required className="staff-input" />
          </label>
          <label className="staff-field">
            <span>Location</span>
            <input name="location" defaultValue={event.location} required className="staff-input" />
          </label>
          <label className="staff-field">
            <span>Starts</span>
            <input
              type="datetime-local"
              name="startsAt"
              defaultValue={toLocalInput(event.startsAt)}
              className="staff-input"
            />
          </label>
          <label className="staff-field">
            <span>Ends</span>
            <input
              type="datetime-local"
              name="endsAt"
              defaultValue={toLocalInput(event.endsAt)}
              className="staff-input"
            />
          </label>
        </div>
        <label className="staff-field">
          <span>Description</span>
          <textarea
            name="description"
            defaultValue={event.description}
            rows={2}
            required
            className="staff-input"
          />
        </label>
        <label className="staff-field staff-field--toggle">
          <span>Featured</span>
          <input
            type="checkbox"
            name="featured"
            value="1"
            defaultChecked={Boolean(event.featured)}
          />
        </label>
        {updateState.error ? (
          <p className="type-caption text-error">{updateState.error}</p>
        ) : null}
        {updateState.success ? (
          <p className="type-caption text-success">{updateState.success}</p>
        ) : null}
        <div className="staff-ops__btn-row">
          <button type="submit" disabled={updating} className="staff-ops__ghost disabled:opacity-60">
            {updating ? "Saving…" : "Save"}
          </button>
        </div>
      </form>

      <form action={deleteAction} className="mt-2">
        <input type="hidden" name="eventId" value={event.id} />
        <button type="submit" disabled={deleting} className="staff-ops__ghost disabled:opacity-60">
          {deleting ? "Removing…" : "Delete"}
        </button>
        {deleteState.error ? (
          <p className="type-caption text-error">{deleteState.error}</p>
        ) : null}
        {deleteState.success ? (
          <p className="type-caption text-success">{deleteState.success}</p>
        ) : null}
      </form>
    </li>
  );
}

export function StaffEventsPanel({ events }: { events: HostelEvent[] }) {
  return (
    <div className="space-y-8">
      <section className="staff-panel" aria-labelledby="create-event">
        <h2 id="create-event" className="staff-title">
          New hostel event
        </h2>
        <p className="staff-lead">
          Published events show on guest Out (after check-in). Demo data survives
          server restarts via the local file store.
        </p>
        <div className="mt-4">
          <CreateEventForm />
        </div>
      </section>

      <section className="staff-panel" aria-labelledby="event-list">
        <h2 id="event-list" className="staff-title">
          On Out
        </h2>
        {events.length === 0 ? (
          <p className="staff-hint">No events yet — publish one above.</p>
        ) : (
          <ul className="space-y-6 mt-4">
            {events.map((event) => (
              <EventRow key={event.id} event={event} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
