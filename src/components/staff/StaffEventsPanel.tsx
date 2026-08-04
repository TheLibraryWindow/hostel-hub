"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import {
  createStaffEvent,
  deleteStaffEvent,
  updateStaffEvent,
  type StaffFormState,
} from "@/lib/staff-actions";
import type { HostelEvent } from "@/lib/types";
import { StatusChip } from "@/components/ui/StatusChip";

const initial: StaffFormState = {};
const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MAX_CELL_EVENTS = 2;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toLocalInput(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** Local YYYY-MM-DD from an ISO timestamp. */
function dateKeyFromIso(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function dateKeyFromParts(y: number, m0: number, day: number): string {
  return `${y}-${pad2(m0 + 1)}-${pad2(day)}`;
}

function todayKey(): string {
  const n = new Date();
  return dateKeyFromParts(n.getFullYear(), n.getMonth(), n.getDate());
}

/** Evening defaults (20:00–22:00) on a local calendar day. */
function eveningDefaultsForDay(key: string): { startIso: string; endIso: string } {
  const [y, m, d] = key.split("-").map(Number);
  const start = new Date(y, m - 1, d, 20, 0, 0, 0);
  const end = new Date(y, m - 1, d, 22, 0, 0, 0);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

function formatDayHeading(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(y, m - 1, d));
}

function formatMonthTitle(year: number, month0: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(new Date(year, month0, 1));
}

function formatEventTime(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

type MonthCell = {
  key: string;
  day: number;
  inMonth: boolean;
};

function buildMonthCells(year: number, month0: number): MonthCell[] {
  const first = new Date(year, month0, 1);
  // Monday-first: Sun=0 → 6, Mon=1 → 0 …
  const startPad = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month0 + 1, 0).getDate();
  const prevDays = new Date(year, month0, 0).getDate();
  const cells: MonthCell[] = [];

  for (let i = 0; i < startPad; i++) {
    const day = prevDays - startPad + 1 + i;
    const prev = month0 === 0 ? 11 : month0 - 1;
    const py = month0 === 0 ? year - 1 : year;
    cells.push({
      key: dateKeyFromParts(py, prev, day),
      day,
      inMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      key: dateKeyFromParts(year, month0, day),
      day,
      inMonth: true,
    });
  }

  let nextDay = 1;
  while (cells.length % 7 !== 0) {
    const next = month0 === 11 ? 0 : month0 + 1;
    const ny = month0 === 11 ? year + 1 : year;
    cells.push({
      key: dateKeyFromParts(ny, next, nextDay),
      day: nextDay,
      inMonth: false,
    });
    nextDay += 1;
  }

  return cells;
}

function CreateEventForm({
  defaultStartsAt,
  defaultEndsAt,
}: {
  defaultStartsAt: string;
  defaultEndsAt: string;
}) {
  const [state, action, pending] = useActionState(createStaffEvent, initial);

  return (
    <form action={action} className="space-y-4">
      <div className="staff-form-grid">
        <label className="staff-field">
          <span>Title</span>
          <input
            name="title"
            required
            className="staff-input"
            placeholder="Hostel family dinner"
          />
        </label>
        <label className="staff-field">
          <span>Location</span>
          <input
            name="location"
            required
            className="staff-input"
            placeholder="Courtyard kitchen"
          />
        </label>
        <label className="staff-field">
          <span>Starts</span>
          <input
            type="datetime-local"
            name="startsAt"
            required
            defaultValue={toLocalInput(defaultStartsAt)}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Ends</span>
          <input
            type="datetime-local"
            name="endsAt"
            required
            defaultValue={toLocalInput(defaultEndsAt)}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Price (€)</span>
          <input
            type="number"
            name="price"
            min={0}
            step={1}
            defaultValue={0}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Capacity</span>
          <input
            type="number"
            name="capacity"
            min={1}
            defaultValue={20}
            className="staff-input"
          />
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
        <input
          name="meetingPoint"
          className="staff-input"
          placeholder="Reception at 19:45"
        />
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

      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary disabled:opacity-60"
      >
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
            {formatEventTime(event.startsAt)} · {event.location}
          </p>
        </div>
        {event.featured ? (
          <StatusChip tone="accent">Featured</StatusChip>
        ) : null}
      </div>

      <form action={updateAction} className="space-y-3 mt-3">
        <input type="hidden" name="eventId" value={event.id} />
        <div className="staff-form-grid">
          <label className="staff-field">
            <span>Title</span>
            <input
              name="title"
              defaultValue={event.title}
              required
              className="staff-input"
            />
          </label>
          <label className="staff-field">
            <span>Location</span>
            <input
              name="location"
              defaultValue={event.location}
              required
              className="staff-input"
            />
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
          <button
            type="submit"
            disabled={updating}
            className="staff-ops__ghost disabled:opacity-60"
          >
            {updating ? "Saving…" : "Save"}
          </button>
        </div>
      </form>

      <form action={deleteAction} className="mt-2">
        <input type="hidden" name="eventId" value={event.id} />
        <button
          type="submit"
          disabled={deleting}
          className="staff-ops__ghost disabled:opacity-60"
        >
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

function DayPanel({
  dayKey,
  dayEvents,
  onClose,
}: {
  dayKey: string;
  dayEvents: HostelEvent[];
  onClose: () => void;
}) {
  const [showCreate, setShowCreate] = useState(dayEvents.length === 0);
  const defaults = eveningDefaultsForDay(dayKey);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="staff-cal-panel" role="dialog" aria-modal="true" aria-labelledby="staff-cal-day-title">
      <div className="staff-cal-panel__backdrop" onClick={onClose} aria-hidden />
      <div className="staff-cal-panel__sheet">
        <header className="staff-cal-panel__head">
          <div>
            <p className="staff-kicker">Day</p>
            <h2 id="staff-cal-day-title" className="staff-title">
              {formatDayHeading(dayKey)}
            </h2>
          </div>
          <button
            type="button"
            className="staff-ops__ghost"
            onClick={onClose}
            aria-label="Close day"
          >
            Close
          </button>
        </header>

        <div className="staff-cal-panel__body">
          {dayEvents.length === 0 ? (
            <p className="staff-hint">Nothing on this day yet.</p>
          ) : (
            <ul className="space-y-6">
              {dayEvents.map((event) => (
                <EventRow key={event.id} event={event} />
              ))}
            </ul>
          )}

          <div className="staff-cal-panel__create">
            {showCreate ? (
              <>
                <h3 className="staff-title">New event</h3>
                <p className="staff-lead mt-1">
                  Defaults to this evening — adjust time if needed.
                </p>
                <div className="mt-4">
                  <CreateEventForm
                    key={dayKey}
                    defaultStartsAt={defaults.startIso}
                    defaultEndsAt={defaults.endIso}
                  />
                </div>
                {dayEvents.length > 0 ? (
                  <button
                    type="button"
                    className="staff-ops__ghost mt-3"
                    onClick={() => setShowCreate(false)}
                  >
                    Cancel
                  </button>
                ) : null}
              </>
            ) : (
              <button
                type="button"
                className="staff-ops__primary"
                onClick={() => setShowCreate(true)}
              >
                Add event
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function StaffEventsPanel({ events }: { events: HostelEvent[] }) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const byDay = useMemo(() => {
    const map = new Map<string, HostelEvent[]>();
    const sorted = [...events].sort(
      (a, b) =>
        new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );
    for (const event of sorted) {
      const key = dateKeyFromIso(event.startsAt);
      const list = map.get(key);
      if (list) list.push(event);
      else map.set(key, [event]);
    }
    return map;
  }, [events]);

  const cells = useMemo(
    () => buildMonthCells(viewYear, viewMonth),
    [viewYear, viewMonth],
  );
  const today = todayKey();

  const selectedEvents = selectedDay
    ? (byDay.get(selectedDay) ?? [])
    : [];

  function shiftMonth(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  return (
    <div className="staff-cal">
      <section className="staff-panel" aria-labelledby="events-cal-title">
        <div className="staff-cal__toolbar">
          <div>
            <h2 id="events-cal-title" className="staff-title">
              {formatMonthTitle(viewYear, viewMonth)}
            </h2>
            <p className="staff-lead mt-1">
              Click a day to open its events — or add one for that date.
            </p>
          </div>
          <div className="staff-ops__btn-row">
            <button
              type="button"
              className="staff-ops__ghost"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
            >
              Prev
            </button>
            <button
              type="button"
              className="staff-ops__ghost"
              onClick={() => {
                const n = new Date();
                setViewYear(n.getFullYear());
                setViewMonth(n.getMonth());
                setSelectedDay(todayKey());
              }}
            >
              Today
            </button>
            <button
              type="button"
              className="staff-ops__ghost"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
            >
              Next
            </button>
          </div>
        </div>

        <div className="staff-cal__weekdays" aria-hidden>
          {WEEKDAYS.map((d) => (
            <span key={d} className="staff-cal__weekday">
              {d}
            </span>
          ))}
        </div>

        <div className="staff-cal__grid" role="grid" aria-label="Events calendar">
          {cells.map((cell) => {
            const dayEvents = byDay.get(cell.key) ?? [];
            const visible = dayEvents.slice(0, MAX_CELL_EVENTS);
            const overflow = dayEvents.length - visible.length;
            const isToday = cell.key === today;
            const isSelected = cell.key === selectedDay;

            return (
              <button
                key={cell.key}
                type="button"
                role="gridcell"
                className={[
                  "staff-cal__day",
                  cell.inMonth ? "" : "staff-cal__day--muted",
                  isToday ? "staff-cal__day--today" : "",
                  isSelected ? "staff-cal__day--selected" : "",
                  dayEvents.length > 0 ? "staff-cal__day--has" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setSelectedDay(cell.key)}
                aria-label={`${formatDayHeading(cell.key)}${
                  dayEvents.length
                    ? `, ${dayEvents.length} event${dayEvents.length === 1 ? "" : "s"}`
                    : ""
                }`}
              >
                <span className="staff-cal__day-num">{cell.day}</span>
                <span className="staff-cal__day-events">
                  {visible.map((ev) => (
                    <span key={ev.id} className="staff-cal__chip">
                      <span className="staff-cal__chip-time">
                        {formatEventTime(ev.startsAt)}
                      </span>{" "}
                      {ev.title}
                    </span>
                  ))}
                  {overflow > 0 ? (
                    <span className="staff-cal__more">+{overflow} more</span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {selectedDay ? (
        <DayPanel
          dayKey={selectedDay}
          dayEvents={selectedEvents}
          onClose={() => setSelectedDay(null)}
        />
      ) : null}
    </div>
  );
}
