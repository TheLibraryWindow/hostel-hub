"use client";

import { useMemo, useRef, useState } from "react";
import { GuestChapterScrollComplete } from "@/components/guest/GuestChapterScrollComplete";
import { formatDayTime, formatPrice, sameDayEventLabel } from "@/lib/guest";
import type { HostelEvent } from "@/lib/types";
import { StatusChip } from "@/components/ui/StatusChip";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
const MAX_CELL_EVENTS = 2;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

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

function formatDayHeading(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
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

function scrollDayPanelIntoView(panel: HTMLElement | null) {
  if (!panel) return;
  // Wait a frame so the selected-day list has painted before scrolling.
  window.requestAnimationFrame(() => {
    panel.scrollIntoView({
      behavior: "smooth",
      block: "end",
      inline: "nearest",
    });
  });
}

/** View-only month calendar of hostel Out events. */
export function GuestOutCalendar({
  events,
  stayId,
  onSelectEvent,
}: {
  events: HostelEvent[];
  stayId?: string;
  onSelectEvent?: (eventId: string) => void;
}) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(todayKey);
  const dayPanelRef = useRef<HTMLDivElement>(null);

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
  const dayEvents = selectedDay ? (byDay.get(selectedDay) ?? []) : [];

  function shiftMonth(delta: number) {
    const d = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
  }

  function selectDay(key: string) {
    setSelectedDay(key);
    scrollDayPanelIntoView(dayPanelRef.current);
  }

  return (
    <div className="guest-out-cal" aria-label="Events calendar">
      <div className="guest-out-cal__toolbar">
        <h2 className="type-card">{formatMonthTitle(viewYear, viewMonth)}</h2>
        <div className="guest-out-cal__nav">
          <button
            type="button"
            className="explore-chip"
            onClick={() => shiftMonth(-1)}
            aria-label="Previous month"
          >
            Prev
          </button>
          <button
            type="button"
            className="explore-chip"
            onClick={() => {
              const n = new Date();
              setViewYear(n.getFullYear());
              setViewMonth(n.getMonth());
              selectDay(todayKey());
            }}
          >
            Today
          </button>
          <button
            type="button"
            className="explore-chip"
            onClick={() => shiftMonth(1)}
            aria-label="Next month"
          >
            Next
          </button>
        </div>
      </div>

      <div className="guest-out-cal__weekdays" aria-hidden>
        {WEEKDAYS.map((d) => (
          <span key={d} className="guest-out-cal__weekday">
            {d}
          </span>
        ))}
      </div>

      <div className="guest-out-cal__grid" role="grid">
        {cells.map((cell) => {
          const cellEvents = byDay.get(cell.key) ?? [];
          const visible = cellEvents.slice(0, MAX_CELL_EVENTS);
          const overflow = cellEvents.length - visible.length;
          return (
            <button
              key={cell.key}
              type="button"
              role="gridcell"
              className={[
                "guest-out-cal__day",
                cell.inMonth ? "" : "guest-out-cal__day--muted",
                cell.key === today ? "guest-out-cal__day--today" : "",
                cell.key === selectedDay ? "guest-out-cal__day--selected" : "",
                cellEvents.length > 0 ? "guest-out-cal__day--has" : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => selectDay(cell.key)}
              aria-label={`${formatDayHeading(cell.key)}${
                cellEvents.length
                  ? `, ${cellEvents.length} event${cellEvents.length === 1 ? "" : "s"}`
                  : ""
              }`}
            >
              <span className="guest-out-cal__day-num">{cell.day}</span>
              <span className="guest-out-cal__day-events">
                {visible.map((ev) => (
                  <span key={ev.id} className="guest-out-cal__chip">
                    <span className="guest-out-cal__chip-time">
                      {formatEventTime(ev.startsAt)}
                    </span>{" "}
                    {ev.title}
                  </span>
                ))}
                {overflow > 0 ? (
                  <span className="guest-out-cal__more">+{overflow}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      <div
        ref={dayPanelRef}
        className="guest-out-cal__day-panel"
        aria-live="polite"
      >
        <p className="type-label text-text-muted">
          {selectedDay ? formatDayHeading(selectedDay) : "Pick a day"}
        </p>
        {dayEvents.length === 0 ? (
          <p className="mt-2 type-body-sm text-text-secondary">
            Nothing on this day.
          </p>
        ) : (
          <ul className="guest-out-cal__event-list mt-3">
            {dayEvents.map((event) => (
              <li key={event.id}>
                <button
                  type="button"
                  className="guest-out-cal__event"
                  onClick={() => onSelectEvent?.(event.id)}
                  disabled={!onSelectEvent}
                >
                  <span className="flex flex-wrap gap-2">
                    <StatusChip tone="neutral">
                      {sameDayEventLabel(event.startsAt)}
                    </StatusChip>
                    <StatusChip tone="accent">
                      {formatPrice(event.price, event.currency)}
                    </StatusChip>
                  </span>
                  <span className="mt-1 block type-body-sm font-medium">
                    {event.title}
                  </span>
                  <span className="mt-0.5 block type-caption text-text-secondary">
                    {formatDayTime(event.startsAt)} · {event.location}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {stayId ? (
        <GuestChapterScrollComplete stayId={stayId} chapter="events" />
      ) : null}
    </div>
  );
}
