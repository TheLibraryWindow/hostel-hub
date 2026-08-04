"use client";

import { useActionState } from "react";
import { StaffLogNewDisclosure } from "@/components/staff/StaffCollapsibleSection";
import { StatusChip } from "@/components/ui/StatusChip";
import { formatRelativeTime } from "@/lib/guest";
import {
  createStaffHandoverNote,
  toggleStaffHandoverPin,
  toggleStaffHandoverResolved,
  type StaffFormState,
} from "@/lib/staff-actions";
import type { HandoverNote } from "@/lib/types";

const initial: StaffFormState = {};

function HandoverNoteActions({ note }: { note: HandoverNote }) {
  const [pinState, pinAction, pinPending] = useActionState(
    toggleStaffHandoverPin,
    initial,
  );
  const [resolveState, resolveAction, resolvePending] = useActionState(
    toggleStaffHandoverResolved,
    initial,
  );

  return (
    <div className="staff-handover__actions">
      <form action={pinAction}>
        <input type="hidden" name="noteId" value={note.id} />
        <input
          type="hidden"
          name="pinned"
          value={note.pinned ? "0" : "1"}
        />
        <button
          type="submit"
          disabled={pinPending || note.resolved}
          className="staff-ops__ghost staff-handover__btn"
        >
          {note.pinned ? "Unpin" : "Pin"}
        </button>
      </form>
      <form action={resolveAction}>
        <input type="hidden" name="noteId" value={note.id} />
        <input
          type="hidden"
          name="resolved"
          value={note.resolved ? "0" : "1"}
        />
        <button
          type="submit"
          disabled={resolvePending}
          className="staff-ops__ghost staff-handover__btn"
        >
          {note.resolved ? "Reopen" : "Resolve"}
        </button>
      </form>
      {pinState.error || resolveState.error ? (
        <span className="type-caption text-error" role="alert">
          {pinState.error ?? resolveState.error}
        </span>
      ) : null}
    </div>
  );
}

/** Running shift handover book for the reception desk. */
export function StaffHandoverPanel({ notes }: { notes: HandoverNote[] }) {
  const [state, action, pending] = useActionState(
    createStaffHandoverNote,
    initial,
  );

  const openNotes = notes.filter((n) => !n.resolved);
  const resolvedNotes = notes.filter((n) => n.resolved);
  const pinnedCount = openNotes.filter((n) => n.pinned).length;

  return (
    <div className="staff-handover">
      <StaffLogNewDisclosure label="Log new handover note…">
      <form action={action} className="staff-handover__compose">
        <div>
          <label
            htmlFor="handover-body"
            className="type-label text-text-muted"
          >
            Note for the next shift
          </label>
          <textarea
            id="handover-body"
            name="body"
            rows={3}
            required
            placeholder="e.g. Boiler reset at 02:00 — check floor 2 hot water in the morning."
            className="mt-2 w-full resize-y rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <div className="staff-handover__compose-row">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="handover-author"
              className="type-label text-text-muted"
            >
              From
            </label>
            <input
              id="handover-author"
              name="authorLabel"
              defaultValue="Desk"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
          <label className="staff-handover__pin-toggle">
            <input type="checkbox" name="pinned" />
            <span className="type-body-sm">Pin for next shift</span>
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
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending ? "Saving…" : "Add handover note"}
        </button>
      </form>
      </StaffLogNewDisclosure>

      {openNotes.length === 0 ? (
        <p className="staff-hint mt-4">
          No open notes — leave one if the next shift needs context.
        </p>
      ) : (
        <ul className="staff-handover__list" aria-label="Open handover notes">
          {openNotes.map((note) => (
            <li
              key={note.id}
              className={`staff-handover__item${note.pinned ? " staff-handover__item--pinned" : ""}`}
            >
              <div className="staff-handover__item-head">
                <div className="flex flex-wrap items-center gap-2">
                  {note.pinned ? (
                    <StatusChip tone="warning">Pinned</StatusChip>
                  ) : null}
                  <span className="type-caption text-text-muted">
                    {note.authorLabel} · {formatRelativeTime(note.createdAt)}
                  </span>
                </div>
              </div>
              <p className="staff-handover__body">{note.body}</p>
              <HandoverNoteActions note={note} />
            </li>
          ))}
        </ul>
      )}

      {resolvedNotes.length > 0 ? (
        <details className="staff-handover__resolved">
          <summary className="type-caption text-text-muted">
            {resolvedNotes.length} resolved
            {pinnedCount > 0
              ? ` · ${pinnedCount} pinned open`
              : ""}
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {resolvedNotes.map((note) => (
              <li
                key={note.id}
                className="staff-handover__item staff-handover__item--resolved"
              >
                <p className="type-caption text-text-muted">
                  {note.authorLabel} · {formatRelativeTime(note.createdAt)}
                </p>
                <p className="staff-handover__body">{note.body}</p>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
