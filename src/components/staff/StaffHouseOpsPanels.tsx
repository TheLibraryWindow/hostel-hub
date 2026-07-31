"use client";

import { useActionState, useMemo, useState } from "react";
import { StatusChip } from "@/components/ui/StatusChip";
import { formatRelativeTime } from "@/lib/guest";
import {
  closeStaffDay,
  createStaffBedTurn,
  createStaffFaultTicket,
  createStaffGuestRequest,
  createStaffIncidentReport,
  createStaffLostFound,
  setStaffBedTurnStatus,
  setStaffFaultSeverity,
  setStaffFaultStatus,
  setStaffGuestRequestStatus,
  setStaffIncidentStatus,
  setStaffLostFoundStatus,
  type StaffFormState,
} from "@/lib/staff-actions";
import type {
  BedTurn,
  DailyCloseSnapshot,
  FaultSeverity,
  FaultStatus,
  FaultTicket,
  GuestRequest,
  GuestRequestKind,
  IncidentCategory,
  IncidentReport,
  IncidentSeverity,
  IncidentStatus,
  LostFoundItem,
} from "@/lib/types";

const initial: StaffFormState = {};

function severityTone(
  severity: FaultSeverity,
): "neutral" | "warning" | "info" | "accent" {
  switch (severity) {
    case "urgent":
    case "high":
      return "warning";
    case "medium":
      return "accent";
    default:
      return "neutral";
  }
}

function faultStatusTone(
  status: FaultStatus,
): "neutral" | "success" | "warning" | "info" {
  switch (status) {
    case "done":
      return "success";
    case "in-progress":
      return "info";
    default:
      return "warning";
  }
}

function FormFeedback({ state }: { state: StaffFormState }) {
  if (state.error) {
    return (
      <p className="type-body-sm text-error" role="alert">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p className="type-body-sm text-success" role="status">
        {state.success}
      </p>
    );
  }
  return null;
}

function FaultTicketActions({ ticket }: { ticket: FaultTicket }) {
  const [statusState, statusAction, statusPending] = useActionState(
    setStaffFaultStatus,
    initial,
  );
  const [sevState, sevAction, sevPending] = useActionState(
    setStaffFaultSeverity,
    initial,
  );

  return (
    <div className="staff-house__item-actions">
      <form action={statusAction} className="staff-house__chip-row">
        <input type="hidden" name="ticketId" value={ticket.id} />
        {ticket.status !== "open" ? (
          <button
            type="submit"
            name="status"
            value="open"
            disabled={statusPending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Open
          </button>
        ) : null}
        {ticket.status !== "in-progress" ? (
          <button
            type="submit"
            name="status"
            value="in-progress"
            disabled={statusPending}
            className="staff-ops__ghost staff-handover__btn"
          >
            In progress
          </button>
        ) : null}
        {ticket.status !== "done" ? (
          <button
            type="submit"
            name="status"
            value="done"
            disabled={statusPending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Done
          </button>
        ) : null}
      </form>
      <form action={sevAction} className="staff-house__sev">
        <input type="hidden" name="ticketId" value={ticket.id} />
        <label className="sr-only" htmlFor={`sev-${ticket.id}`}>
          Severity
        </label>
        <select
          id={`sev-${ticket.id}`}
          name="severity"
          defaultValue={ticket.severity}
          disabled={sevPending}
          className="staff-house__select"
          onChange={(e) => e.currentTarget.form?.requestSubmit()}
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
      </form>
      {statusState.error || sevState.error ? (
        <span className="type-caption text-error" role="alert">
          {statusState.error ?? sevState.error}
        </span>
      ) : null}
    </div>
  );
}

export function StaffFaultPanel({ tickets }: { tickets: FaultTicket[] }) {
  const [state, action, pending] = useActionState(
    createStaffFaultTicket,
    initial,
  );
  const open = tickets.filter((t) => t.status !== "done");
  const done = tickets.filter((t) => t.status === "done");

  return (
    <div className="staff-house">
      <form action={action} className="staff-handover__compose">
        <div>
          <label htmlFor="fault-title" className="type-label text-text-muted">
            Fault title
          </label>
          <input
            id="fault-title"
            name="title"
            required
            placeholder="e.g. Shower drain slow"
            className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <div>
          <label htmlFor="fault-detail" className="type-label text-text-muted">
            Detail
          </label>
          <textarea
            id="fault-detail"
            name="detail"
            rows={2}
            required
            placeholder="What’s broken and what guests are seeing."
            className="mt-2 w-full resize-y rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <div className="staff-handover__compose-row">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="fault-location"
              className="type-label text-text-muted"
            >
              Location
            </label>
            <input
              id="fault-location"
              name="location"
              placeholder="Floor / room / area"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
          <div className="min-w-0" style={{ width: "8.5rem" }}>
            <label
              htmlFor="fault-severity"
              className="type-label text-text-muted"
            >
              Severity
            </label>
            <select
              id="fault-severity"
              name="severity"
              defaultValue="medium"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="urgent">Urgent</option>
            </select>
          </div>
        </div>
        <FormFeedback state={state} />
        <button
          type="submit"
          disabled={pending}
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending ? "Saving…" : "Open fault ticket"}
        </button>
      </form>

      {open.length === 0 ? (
        <p className="staff-hint mt-4">No open faults — house is clear.</p>
      ) : (
        <ul className="staff-handover__list" aria-label="Open fault tickets">
          {open.map((ticket) => (
            <li key={ticket.id} className="staff-handover__item">
              <div className="staff-handover__item-head">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip tone={faultStatusTone(ticket.status)}>
                    {ticket.status === "in-progress" ? "In progress" : "Open"}
                  </StatusChip>
                  <StatusChip tone={severityTone(ticket.severity)}>
                    {ticket.severity}
                  </StatusChip>
                  <span className="type-caption text-text-muted">
                    {ticket.reportedBy} · {formatRelativeTime(ticket.updatedAt)}
                  </span>
                </div>
              </div>
              <p className="type-body-sm font-semibold text-text-primary">
                {ticket.title}
              </p>
              <p className="staff-handover__body mt-1">{ticket.detail}</p>
              <p className="mt-1 type-caption text-text-muted">
                {ticket.location}
              </p>
              <FaultTicketActions ticket={ticket} />
            </li>
          ))}
        </ul>
      )}

      {done.length > 0 ? (
        <details className="staff-handover__resolved">
          <summary className="type-caption text-text-muted">
            {done.length} done
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {done.map((ticket) => (
              <li
                key={ticket.id}
                className="staff-handover__item staff-handover__item--resolved"
              >
                <p className="type-caption text-text-muted">
                  {ticket.title} · {formatRelativeTime(ticket.updatedAt)}
                </p>
                <FaultTicketActions ticket={ticket} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

type BedOption = {
  bedId: string;
  bedLabel: string;
  roomId: string;
  roomName: string;
};

function TurnActions({ turn }: { turn: BedTurn }) {
  const [state, action, pending] = useActionState(
    setStaffBedTurnStatus,
    initial,
  );

  return (
    <div className="staff-house__item-actions">
      <form action={action} className="staff-house__chip-row">
        <input type="hidden" name="turnId" value={turn.id} />
        {turn.status !== "dirty" ? (
          <button
            type="submit"
            name="status"
            value="dirty"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Dirty
          </button>
        ) : null}
        {turn.status !== "cleaning" ? (
          <button
            type="submit"
            name="status"
            value="cleaning"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Cleaning
          </button>
        ) : null}
        {turn.status !== "ready" ? (
          <button
            type="submit"
            name="status"
            value="ready"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Ready
          </button>
        ) : null}
      </form>
      {state.error ? (
        <span className="type-caption text-error" role="alert">
          {state.error}
        </span>
      ) : null}
    </div>
  );
}

export function StaffBedTurnPanel({
  turns,
  beds,
}: {
  turns: BedTurn[];
  beds: BedOption[];
}) {
  const [state, action, pending] = useActionState(createStaffBedTurn, initial);
  const [roomId, setRoomId] = useState(beds[0]?.roomId ?? "");

  const rooms = useMemo(() => {
    const map = new Map<string, string>();
    for (const b of beds) map.set(b.roomId, b.roomName);
    return [...map.entries()].map(([id, name]) => ({ id, name }));
  }, [beds]);

  const bedsInRoom = beds.filter((b) => b.roomId === roomId);
  const active = turns.filter((t) => t.status !== "ready");
  const ready = turns.filter((t) => t.status === "ready");

  const labelFor = (turn: BedTurn) => {
    const bed = beds.find((b) => b.bedId === turn.bedId);
    return bed
      ? `${bed.roomName} · ${bed.bedLabel}`
      : `${turn.roomId} · ${turn.bedId}`;
  };

  return (
    <div className="staff-house">
      <form action={action} className="staff-handover__compose">
        <div className="staff-handover__compose-row">
          <div className="min-w-0 flex-1">
            <label htmlFor="turn-room" className="type-label text-text-muted">
              Room
            </label>
            <select
              id="turn-room"
              name="roomId"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            >
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="turn-bed" className="type-label text-text-muted">
              Bed
            </label>
            <select
              id="turn-bed"
              name="bedId"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
              defaultValue={bedsInRoom[0]?.bedId}
              key={roomId}
            >
              {bedsInRoom.map((b) => (
                <option key={b.bedId} value={b.bedId}>
                  {b.bedLabel}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="turn-note" className="type-label text-text-muted">
            Note (optional)
          </label>
          <input
            id="turn-note"
            name="note"
            placeholder="e.g. Strip locker, stained pillow"
            className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <FormFeedback state={state} />
        <button
          type="submit"
          disabled={pending || bedsInRoom.length === 0}
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending ? "Saving…" : "Mark bed dirty"}
        </button>
      </form>

      {active.length === 0 ? (
        <p className="staff-hint mt-4">
          No dirty or cleaning beds — departures spawn work automatically.
        </p>
      ) : (
        <ul className="staff-handover__list" aria-label="Bed turns">
          {active.map((turn) => (
            <li key={turn.id} className="staff-handover__item">
              <div className="staff-handover__item-head">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip
                    tone={turn.status === "cleaning" ? "info" : "warning"}
                  >
                    {turn.status === "cleaning" ? "Cleaning" : "Dirty"}
                  </StatusChip>
                  {turn.reason === "departure" ? (
                    <StatusChip tone="accent">Departure</StatusChip>
                  ) : null}
                  <span className="type-caption text-text-muted">
                    {formatRelativeTime(turn.updatedAt)}
                  </span>
                </div>
              </div>
              <p className="type-body-sm font-semibold text-text-primary">
                {labelFor(turn)}
              </p>
              {turn.guestName ? (
                <p className="type-caption text-text-muted">
                  Guest · {turn.guestName}
                </p>
              ) : null}
              {turn.note ? (
                <p className="staff-handover__body mt-1">{turn.note}</p>
              ) : null}
              <TurnActions turn={turn} />
            </li>
          ))}
        </ul>
      )}

      {ready.length > 0 ? (
        <details className="staff-handover__resolved">
          <summary className="type-caption text-text-muted">
            {ready.length} ready
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {ready.map((turn) => (
              <li
                key={turn.id}
                className="staff-handover__item staff-handover__item--resolved"
              >
                <p className="type-caption text-text-muted">
                  {labelFor(turn)}
                  {turn.guestName ? ` · ${turn.guestName}` : ""}
                </p>
                <TurnActions turn={turn} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

function LostFoundActions({ item }: { item: LostFoundItem }) {
  const [state, action, pending] = useActionState(
    setStaffLostFoundStatus,
    initial,
  );

  return (
    <div className="staff-house__item-actions">
      <form action={action} className="staff-house__chip-row">
        <input type="hidden" name="itemId" value={item.id} />
        {item.status !== "found" ? (
          <button
            type="submit"
            name="status"
            value="found"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Found
          </button>
        ) : null}
        {item.status !== "claimed" ? (
          <button
            type="submit"
            name="status"
            value="claimed"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Claimed
          </button>
        ) : null}
        {item.status !== "disposed" ? (
          <button
            type="submit"
            name="status"
            value="disposed"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Dispose
          </button>
        ) : null}
      </form>
      {state.error ? (
        <span className="type-caption text-error" role="alert">
          {state.error}
        </span>
      ) : null}
    </div>
  );
}

export function StaffLostFoundPanel({ items }: { items: LostFoundItem[] }) {
  const [state, action, pending] = useActionState(
    createStaffLostFound,
    initial,
  );
  const found = items.filter((i) => i.status === "found");
  const closed = items.filter((i) => i.status !== "found");

  return (
    <div className="staff-house">
      <form action={action} className="staff-handover__compose">
        <div>
          <label htmlFor="lf-desc" className="type-label text-text-muted">
            Item
          </label>
          <input
            id="lf-desc"
            name="description"
            required
            placeholder="e.g. Black USB-C charger"
            className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <div>
          <label htmlFor="lf-loc" className="type-label text-text-muted">
            Found where
          </label>
          <input
            id="lf-loc"
            name="locationFound"
            required
            placeholder="Cinema sofa, kitchen…"
            className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <FormFeedback state={state} />
        <button
          type="submit"
          disabled={pending}
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending ? "Saving…" : "Log found item"}
        </button>
      </form>

      {found.length === 0 ? (
        <p className="staff-hint mt-4">Nothing waiting to be claimed.</p>
      ) : (
        <ul className="staff-handover__list" aria-label="Lost and found">
          {found.map((item) => (
            <li key={item.id} className="staff-handover__item">
              <div className="staff-handover__item-head">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip tone="warning">Found</StatusChip>
                  <span className="type-caption text-text-muted">
                    {item.loggedBy} · {formatRelativeTime(item.createdAt)}
                  </span>
                </div>
              </div>
              <p className="type-body-sm font-semibold text-text-primary">
                {item.description}
              </p>
              <p className="type-caption text-text-muted">
                {item.locationFound}
              </p>
              <LostFoundActions item={item} />
            </li>
          ))}
        </ul>
      )}

      {closed.length > 0 ? (
        <details className="staff-handover__resolved">
          <summary className="type-caption text-text-muted">
            {closed.length} claimed / disposed
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {closed.map((item) => (
              <li
                key={item.id}
                className="staff-handover__item staff-handover__item--resolved"
              >
                <p className="type-caption text-text-muted">
                  {item.description} · {item.status}
                  {item.claimedBy ? ` · ${item.claimedBy}` : ""}
                </p>
                <LostFoundActions item={item} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

const KIND_LABEL: Record<GuestRequestKind, string> = {
  "late-checkout": "Late checkout",
  "room-move": "Room move",
  "extra-towels": "Extra towels",
  other: "Other",
};

function RequestActions({
  request,
  requireApproval,
}: {
  request: GuestRequest;
  requireApproval: boolean;
}) {
  const [state, action, pending] = useActionState(
    setStaffGuestRequestStatus,
    initial,
  );
  const isPending = request.status === "open";

  return (
    <div className="staff-house__item-actions">
      <form action={action} className="staff-house__chip-row">
        <input type="hidden" name="requestId" value={request.id} />
        {requireApproval && isPending ? (
          <>
            <button
              type="submit"
              name="status"
              value="approved"
              disabled={pending}
              className="staff-ops__primary staff-handover__btn"
            >
              Approve
            </button>
            <button
              type="submit"
              name="status"
              value="declined"
              disabled={pending}
              className="staff-ops__ghost staff-handover__btn"
            >
              Decline
            </button>
          </>
        ) : (
          <>
            {request.status !== "open" ? (
              <button
                type="submit"
                name="status"
                value="open"
                disabled={pending}
                className="staff-ops__ghost staff-handover__btn"
              >
                {requireApproval ? "Pending" : "Open"}
              </button>
            ) : null}
            {request.status !== "approved" ? (
              <button
                type="submit"
                name="status"
                value="approved"
                disabled={pending}
                className="staff-ops__ghost staff-handover__btn"
              >
                Approve
              </button>
            ) : null}
            {request.status !== "declined" ? (
              <button
                type="submit"
                name="status"
                value="declined"
                disabled={pending}
                className="staff-ops__ghost staff-handover__btn"
              >
                Decline
              </button>
            ) : null}
            {request.status !== "done" ? (
              <button
                type="submit"
                name="status"
                value="done"
                disabled={pending}
                className="staff-ops__ghost staff-handover__btn"
              >
                Done
              </button>
            ) : null}
          </>
        )}
        {requireApproval && request.status === "approved" ? (
          <button
            type="submit"
            name="status"
            value="done"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Done
          </button>
        ) : null}
      </form>
      {state.error ? (
        <span className="type-caption text-error" role="alert">
          {state.error}
        </span>
      ) : null}
    </div>
  );
}

export function StaffGuestRequestPanel({
  requests,
  requireApproval = false,
}: {
  requests: GuestRequest[];
  requireApproval?: boolean;
}) {
  const [state, action, pending] = useActionState(
    createStaffGuestRequest,
    initial,
  );
  const open = requests.filter(
    (r) => r.status === "open" || r.status === "approved",
  );
  const closed = requests.filter(
    (r) => r.status === "declined" || r.status === "done",
  );

  return (
    <div className="staff-house">
      <form action={action} className="staff-handover__compose">
        <div className="staff-handover__compose-row">
          <div className="min-w-0 flex-1">
            <label htmlFor="req-guest" className="type-label text-text-muted">
              Guest
            </label>
            <input
              id="req-guest"
              name="guestName"
              required
              placeholder="First name"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="req-kind" className="type-label text-text-muted">
              Type
            </label>
            <select
              id="req-kind"
              name="kind"
              defaultValue="late-checkout"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            >
              <option value="late-checkout">Late checkout</option>
              <option value="room-move">Room move</option>
              <option value="extra-towels">Extra towels</option>
              <option value="other">Other</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="req-room" className="type-label text-text-muted">
            Room (optional)
          </label>
          <input
            id="req-room"
            name="roomLabel"
            placeholder="Courtyard Dorm 4"
            className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <div>
          <label htmlFor="req-detail" className="type-label text-text-muted">
            Detail
          </label>
          <textarea
            id="req-detail"
            name="detail"
            rows={2}
            required
            placeholder="What they asked for."
            className="mt-2 w-full resize-y rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <FormFeedback state={state} />
        <button
          type="submit"
          disabled={pending}
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending
            ? "Saving…"
            : requireApproval
              ? "Log pending request"
              : "Add guest request"}
        </button>
      </form>

      {open.length === 0 ? (
        <p className="staff-hint mt-4">
          {requireApproval
            ? "No pending or approved requests."
            : "No open guest requests."}
        </p>
      ) : (
        <ul className="staff-handover__list" aria-label="Guest requests">
          {open.map((request) => (
            <li key={request.id} className="staff-handover__item">
              <div className="staff-handover__item-head">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip
                    tone={
                      request.status === "approved"
                        ? "success"
                        : requireApproval
                          ? "warning"
                          : "warning"
                    }
                  >
                    {request.status === "approved"
                      ? "Approved"
                      : requireApproval
                        ? "Pending"
                        : "Open"}
                  </StatusChip>
                  <StatusChip tone="neutral">
                    {KIND_LABEL[request.kind]}
                  </StatusChip>
                  {request.source === "guest" ? (
                    <StatusChip tone="neutral">Guest</StatusChip>
                  ) : null}
                  <span className="type-caption text-text-muted">
                    {formatRelativeTime(request.updatedAt)}
                  </span>
                </div>
              </div>
              <p className="type-body-sm font-semibold text-text-primary">
                {request.guestName}
                {request.roomLabel ? ` · ${request.roomLabel}` : ""}
              </p>
              <p className="staff-handover__body mt-1">{request.detail}</p>
              {request.decidedBy && request.status !== "open" ? (
                <p className="type-caption text-text-muted mt-1">
                  {request.status} by {request.decidedBy}
                </p>
              ) : null}
              <RequestActions
                request={request}
                requireApproval={requireApproval}
              />
            </li>
          ))}
        </ul>
      )}

      {closed.length > 0 ? (
        <details className="staff-handover__resolved">
          <summary className="type-caption text-text-muted">
            {closed.length} closed
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {closed.map((request) => (
              <li
                key={request.id}
                className="staff-handover__item staff-handover__item--resolved"
              >
                <p className="type-caption text-text-muted">
                  {request.guestName} · {KIND_LABEL[request.kind]} ·{" "}
                  {request.status}
                  {request.decidedBy ? ` · ${request.decidedBy}` : ""}
                </p>
                <RequestActions
                  request={request}
                  requireApproval={requireApproval}
                />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

const CATEGORY_LABEL: Record<IncidentCategory, string> = {
  injury: "Injury",
  theft: "Theft",
  conflict: "Conflict",
  medical: "Medical",
  other: "Other",
};

function incidentSeverityTone(
  severity: IncidentSeverity,
): "neutral" | "warning" | "info" | "accent" {
  switch (severity) {
    case "critical":
    case "high":
      return "warning";
    case "medium":
      return "accent";
    default:
      return "neutral";
  }
}

function incidentStatusTone(
  status: IncidentStatus,
): "neutral" | "success" | "warning" | "info" {
  switch (status) {
    case "closed":
      return "success";
    case "reviewed":
      return "info";
    default:
      return "warning";
  }
}

function IncidentActions({ incident }: { incident: IncidentReport }) {
  const [state, action, pending] = useActionState(
    setStaffIncidentStatus,
    initial,
  );

  return (
    <div className="staff-house__item-actions">
      <form action={action} className="staff-house__chip-row">
        <input type="hidden" name="incidentId" value={incident.id} />
        {incident.status !== "open" ? (
          <button
            type="submit"
            name="status"
            value="open"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Open
          </button>
        ) : null}
        {incident.status !== "reviewed" ? (
          <button
            type="submit"
            name="status"
            value="reviewed"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Reviewed
          </button>
        ) : null}
        {incident.status !== "closed" ? (
          <button
            type="submit"
            name="status"
            value="closed"
            disabled={pending}
            className="staff-ops__ghost staff-handover__btn"
          >
            Close
          </button>
        ) : null}
      </form>
      {state.error ? (
        <span className="type-caption text-error" role="alert">
          {state.error}
        </span>
      ) : null}
    </div>
  );
}

export function StaffIncidentPanel({
  incidents,
}: {
  incidents: IncidentReport[];
}) {
  const [state, action, pending] = useActionState(
    createStaffIncidentReport,
    initial,
  );
  const open = incidents.filter((i) => i.status !== "closed");
  const closed = incidents.filter((i) => i.status === "closed");

  return (
    <div className="staff-house">
      <form action={action} className="staff-handover__compose">
        <div>
          <label
            htmlFor="incident-summary"
            className="type-label text-text-muted"
          >
            What happened
          </label>
          <textarea
            id="incident-summary"
            name="summary"
            rows={2}
            required
            placeholder="Short factual summary for the desk log."
            className="mt-2 w-full resize-y rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          />
        </div>
        <div className="staff-handover__compose-row">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="incident-category"
              className="type-label text-text-muted"
            >
              Type
            </label>
            <select
              id="incident-category"
              name="category"
              defaultValue="other"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            >
              <option value="injury">Injury</option>
              <option value="theft">Theft</option>
              <option value="conflict">Conflict</option>
              <option value="medical">Medical</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="min-w-0" style={{ width: "8.5rem" }}>
            <label
              htmlFor="incident-severity"
              className="type-label text-text-muted"
            >
              Severity
            </label>
            <select
              id="incident-severity"
              name="severity"
              defaultValue="medium"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical">Critical</option>
            </select>
          </div>
        </div>
        <div className="staff-handover__compose-row">
          <div className="min-w-0 flex-1">
            <label
              htmlFor="incident-room"
              className="type-label text-text-muted"
            >
              Room / area (optional)
            </label>
            <input
              id="incident-room"
              name="roomNote"
              placeholder="e.g. Courtyard · Kitchen"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
          <div className="min-w-0 flex-1">
            <label
              htmlFor="incident-guest"
              className="type-label text-text-muted"
            >
              Guest note (optional)
            </label>
            <input
              id="incident-guest"
              name="guestNote"
              placeholder="Name / bed — staff only"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
        </div>
        <FormFeedback state={state} />
        <button
          type="submit"
          disabled={pending}
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending ? "Saving…" : "Log incident"}
        </button>
      </form>

      {open.length === 0 ? (
        <p className="staff-hint mt-4">No open incidents.</p>
      ) : (
        <ul className="staff-handover__list" aria-label="Open incidents">
          {open.map((incident) => (
            <li key={incident.id} className="staff-handover__item">
              <div className="staff-handover__item-head">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusChip tone={incidentStatusTone(incident.status)}>
                    {incident.status === "reviewed" ? "Reviewed" : "Open"}
                  </StatusChip>
                  <StatusChip tone={incidentSeverityTone(incident.severity)}>
                    {incident.severity}
                  </StatusChip>
                  <StatusChip tone="neutral">
                    {CATEGORY_LABEL[incident.category]}
                  </StatusChip>
                  <span className="type-caption text-text-muted">
                    {incident.reportedBy} ·{" "}
                    {formatRelativeTime(incident.updatedAt)}
                  </span>
                </div>
              </div>
              <p className="staff-handover__body mt-1">{incident.summary}</p>
              {incident.roomNote || incident.guestNote ? (
                <p className="mt-1 type-caption text-text-muted">
                  {[incident.roomNote, incident.guestNote]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              ) : null}
              <IncidentActions incident={incident} />
            </li>
          ))}
        </ul>
      )}

      {closed.length > 0 ? (
        <details className="staff-handover__resolved">
          <summary className="type-caption text-text-muted">
            {closed.length} closed
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {closed.map((incident) => (
              <li
                key={incident.id}
                className="staff-handover__item staff-handover__item--resolved"
              >
                <p className="type-caption text-text-muted">
                  {CATEGORY_LABEL[incident.category]} ·{" "}
                  {incident.summary.slice(0, 72)}
                  {incident.summary.length > 72 ? "…" : ""} ·{" "}
                  {formatRelativeTime(incident.updatedAt)}
                </p>
                <IncidentActions incident={incident} />
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

type DailyCloseDraft = Omit<
  DailyCloseSnapshot,
  "id" | "closedAt" | "closedBy" | "note"
>;

export function StaffDailyClosePanel({
  draft,
  snapshots,
  todayClosed,
}: {
  draft: DailyCloseDraft;
  snapshots: DailyCloseSnapshot[];
  todayClosed: boolean;
}) {
  const [state, action, pending] = useActionState(closeStaffDay, initial);

  return (
    <div className="staff-house">
      <div className="staff-desk__list staff-desk__list--compact mb-4">
        <div className="staff-desk__row staff-desk__row--compact">
          <p className="type-body-sm font-medium">Occupancy</p>
          <p className="type-caption text-text-muted">
            {draft.occupiedBeds} / {draft.totalBeds} beds · {draft.roomCount}{" "}
            rooms · {draft.leavingToday} leaving
          </p>
        </div>
        <div className="staff-desk__row staff-desk__row--compact">
          <p className="type-body-sm font-medium">Open faults</p>
          <StatusChip tone={draft.openFaults > 0 ? "warning" : "success"}>
            {draft.openFaults}
          </StatusChip>
        </div>
        <div className="staff-desk__row staff-desk__row--compact">
          <p className="type-body-sm font-medium">Pending requests</p>
          <StatusChip
            tone={draft.pendingGuestRequests > 0 ? "warning" : "success"}
          >
            {draft.pendingGuestRequests}
          </StatusChip>
        </div>
        <div className="staff-desk__row staff-desk__row--compact">
          <p className="type-body-sm font-medium">Open incidents</p>
          <StatusChip tone={draft.openIncidents > 0 ? "warning" : "success"}>
            {draft.openIncidents}
          </StatusChip>
        </div>
        <div className="staff-desk__row staff-desk__row--compact">
          <p className="type-body-sm font-medium">Pinned handover</p>
          <StatusChip
            tone={draft.pinnedHandoverNotes.length > 0 ? "info" : "neutral"}
          >
            {draft.pinnedHandoverNotes.length}
          </StatusChip>
        </div>
      </div>

      {draft.pinnedHandoverNotes.length > 0 ? (
        <ul
          className="staff-handover__list mb-4"
          aria-label="Pinned handover notes"
        >
          {draft.pinnedHandoverNotes.map((note) => (
            <li
              key={note.id}
              className="staff-handover__item staff-handover__item--pinned"
            >
              <p className="type-caption text-text-muted">{note.authorLabel}</p>
              <p className="staff-handover__body">{note.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="staff-hint mb-4">
          No pinned open handover notes right now.
        </p>
      )}

      <form action={action} className="staff-handover__compose">
        <div className="staff-handover__compose-row">
          <div className="min-w-0" style={{ width: "9rem" }}>
            <label htmlFor="close-by" className="type-label text-text-muted">
              Closed by
            </label>
            <input
              id="close-by"
              name="closedBy"
              placeholder="Desk"
              defaultValue="Desk"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
          <div className="min-w-0 flex-1">
            <label htmlFor="close-note" className="type-label text-text-muted">
              Closing note (optional)
            </label>
            <input
              id="close-note"
              name="note"
              placeholder="Anything the next shift should know"
              className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
            />
          </div>
        </div>
        <FormFeedback state={state} />
        <button
          type="submit"
          disabled={pending}
          className="staff-ops__primary staff-ops__primary--block"
        >
          {pending
            ? "Saving…"
            : todayClosed
              ? `Update close for ${draft.dateKey}`
              : `Close day · ${draft.dateKey}`}
        </button>
      </form>

      {snapshots.length > 0 ? (
        <details className="staff-handover__resolved" open>
          <summary className="type-caption text-text-muted">
            {snapshots.length} saved snapshot
            {snapshots.length === 1 ? "" : "s"}
          </summary>
          <ul className="staff-handover__list staff-handover__list--resolved">
            {snapshots.map((snap) => (
              <li key={snap.id} className="staff-handover__item">
                <div className="staff-handover__item-head">
                  <p className="type-body-sm font-semibold text-text-primary">
                    {snap.dateKey}
                  </p>
                  <span className="type-caption text-text-muted">
                    {snap.closedBy} · {formatRelativeTime(snap.closedAt)}
                  </span>
                </div>
                <p className="type-caption text-text-muted mt-1">
                  {snap.occupiedBeds}/{snap.totalBeds} beds · {snap.openFaults}{" "}
                  faults · {snap.pendingGuestRequests} requests ·{" "}
                  {snap.openIncidents} incidents ·{" "}
                  {snap.pinnedHandoverNotes.length} pinned
                </p>
                {snap.note ? (
                  <p className="staff-handover__body mt-1">{snap.note}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
