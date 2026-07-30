"use client";

import dynamic from "next/dynamic";
import { useDeferredValue, useMemo, useState } from "react";
import { EventCard } from "@/components/guest/EventCard";
import { StatusChip } from "@/components/ui/StatusChip";
import { isSameLocalDay, isThisWeekend } from "@/lib/guest";
import type { EventCategory, Hostel, HostelEvent } from "@/lib/types";

const EventsMap = dynamic(
  () =>
    import("@/components/guest/EventsMap").then((mod) => mod.EventsMap),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-full items-center justify-center bg-surface-accent/60 type-caption"
        aria-hidden
      >
        Loading map…
      </div>
    ),
  },
);

type FilterId =
  | "all"
  | "hostel"
  | "nearby"
  | "free"
  | "food"
  | "culture"
  | "nightlife"
  | "tours"
  | "outdoors"
  | "weekend";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "hostel", label: "At hostel" },
  { id: "nearby", label: "Near" },
  { id: "free", label: "Free" },
  { id: "food", label: "Food" },
  { id: "culture", label: "Culture" },
  { id: "nightlife", label: "Nightlife" },
  { id: "tours", label: "Tours" },
  { id: "outdoors", label: "Outdoors" },
  { id: "weekend", label: "This weekend" },
];

const TOP_EVENTS_LIMIT = 4;

function matchesFilter(event: HostelEvent, filter: FilterId): boolean {
  if (filter === "all") return true;
  if (filter === "weekend") return isThisWeekend(event.startsAt);
  if (filter === "free") {
    return event.price === 0 || event.category.includes("free");
  }
  return event.category.includes(filter as EventCategory);
}

function byStartsAt(a: HostelEvent, b: HostelEvent) {
  return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
}

export function EventsExperience({
  hostel,
  events,
}: {
  hostel: Hostel;
  events: HostelEvent[];
}) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const deferredFilter = useDeferredValue(filter);

  const sorted = useMemo(() => [...events].sort(byStartsAt), [events]);

  const filtered = useMemo(
    () => sorted.filter((event) => matchesFilter(event, deferredFilter)),
    [sorted, deferredFilter],
  );

  const todayEvents = useMemo(
    () => filtered.filter((event) => isSameLocalDay(event.startsAt)),
    [filtered],
  );

  const todayIds = useMemo(
    () => new Set(todayEvents.map((event) => event.id)),
    [todayEvents],
  );

  /** Curated highlights — featured first, then high-interest categories; skip already listed today. */
  const topEvents = useMemo(() => {
    const featured = filtered
      .filter((event) => event.featured && !todayIds.has(event.id))
      .sort(byStartsAt);

    if (featured.length >= TOP_EVENTS_LIMIT) {
      return featured.slice(0, TOP_EVENTS_LIMIT);
    }

    const featuredIds = new Set(featured.map((event) => event.id));
    const fallbackCategories: EventCategory[] = [
      "nightlife",
      "food",
      "culture",
      "hostel",
    ];
    const extras = filtered
      .filter(
        (event) =>
          !todayIds.has(event.id) &&
          !featuredIds.has(event.id) &&
          event.category.some((c) => fallbackCategories.includes(c)),
      )
      .sort(byStartsAt);

    return [...featured, ...extras].slice(0, TOP_EVENTS_LIMIT);
  }, [filtered, todayIds]);

  const topIds = useMemo(
    () => new Set(topEvents.map((event) => event.id)),
    [topEvents],
  );

  const otherEvents = useMemo(
    () =>
      filtered.filter(
        (event) => !todayIds.has(event.id) && !topIds.has(event.id),
      ),
    [filtered, todayIds, topIds],
  );

  const activeSelectedId = useMemo(() => {
    if (!selectedEventId) return null;
    return filtered.some((e) => e.id === selectedEventId)
      ? selectedEventId
      : null;
  }, [filtered, selectedEventId]);

  function toggleJoined(id: string) {
    setJoinedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleSaved(id: string) {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectEvent(id: string) {
    setSelectedEventId(id);
    const el = document.getElementById(`event-${id}`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function renderEventCard(
    event: HostelEvent,
    index: number,
    { compact = false }: { compact?: boolean } = {},
  ) {
    return (
      <li
        key={event.id}
        id={`event-${event.id}`}
        className={`animate-fade-rise animate-delay-${Math.min(index + 1, 5)} scroll-mt-4`}
      >
        <EventCard
          event={event}
          compact={compact}
          selected={activeSelectedId === event.id}
          joined={joinedIds.has(event.id)}
          saved={savedIds.has(event.id)}
          onSelect={() => setSelectedEventId(event.id)}
          onToggleJoin={() => toggleJoined(event.id)}
          onToggleSave={() => toggleSaved(event.id)}
        />
      </li>
    );
  }

  return (
    <div className="space-y-8">
      <header className="animate-fade-rise">
        <div className="flex flex-wrap items-center gap-2">
          <p className="type-label text-text-muted">Events</p>
          <StatusChip tone="info">Demo</StatusChip>
        </div>
        <h1 className="mt-2 type-page">
          At the hostel and just around the corner.
        </h1>
        <p className="mt-2 type-body text-text-secondary">
          Dinners, walks, comedy, wine — join what fits your evening in{" "}
          {hostel.neighbourhood}.
        </p>
      </header>

      <section
        className="space-y-3 animate-fade-rise animate-delay-1"
        aria-labelledby="today-heading"
      >
        <div>
          <p className="type-label text-text-muted">Today</p>
          <h2 id="today-heading" className="type-section">
            What’s on today
          </h2>
          <p className="mt-1 type-body-sm text-text-secondary">
            Happening at the hostel or nearby before tomorrow.
          </p>
        </div>
        {todayEvents.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] bg-surface-accent/50 px-5 py-6 text-center type-body-sm text-text-secondary">
            Nothing scheduled for today — browse top picks below, or check the
            map for what’s coming up.
          </p>
        ) : (
          <ul className="space-y-4">
            {todayEvents.map((event, index) =>
              renderEventCard(event, index, { compact: true }),
            )}
          </ul>
        )}
      </section>

      <section
        className="space-y-3 animate-fade-rise animate-delay-2"
        aria-labelledby="top-heading"
      >
        <div>
          <p className="type-label text-text-muted">Staff picks</p>
          <h2 id="top-heading" className="type-section">
            Top events
          </h2>
          <p className="mt-1 type-body-sm text-text-secondary">
            Comedy, music, wine and hostel favourites worth planning around.
          </p>
        </div>
        {topEvents.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] bg-surface-accent/50 px-5 py-6 text-center type-body-sm text-text-secondary">
            No highlighted events match that filter. Try All, or clear a
            category.
          </p>
        ) : (
          <ul className="space-y-5">
            {topEvents.map((event, index) => renderEventCard(event, index))}
          </ul>
        )}
      </section>

      <section
        className="space-y-4 animate-fade-rise animate-delay-3"
        aria-labelledby="map-heading"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="type-label text-text-muted">Around you</p>
            <h2 id="map-heading" className="type-section">
              Map &amp; more events
            </h2>
            <p className="mt-1 type-body-sm text-text-secondary">
              Everything nearby on the map
              {otherEvents.length > 0
                ? `, plus ${otherEvents.length} more below`
                : ""}
              .
            </p>
          </div>
          <p className="type-caption">
            {filtered.length}{" "}
            {filtered.length === 1 ? "experience" : "experiences"}
            {filter !== "all" ? " · filtered" : ""}
          </p>
        </div>

        <div
          className="flex gap-2 overflow-x-auto pb-1 type-caption [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="toolbar"
          aria-label="Filter events"
        >
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={`shrink-0 rounded-full px-3.5 py-2 transition-colors ${
                  active
                    ? "bg-surface-inverse text-text-inverse"
                    : "bg-surface-elevated text-text-secondary ring-1 ring-border hover:text-text-primary"
                }`}
                aria-pressed={active}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div
          className="events-map-shell h-56 overflow-hidden rounded-[var(--radius-xl)] bg-[var(--surface)] shadow-soft ring-1 ring-border sm:h-64"
          aria-label="Events map"
        >
          <EventsMap
            hostel={hostel}
            events={filtered}
            selectedEventId={activeSelectedId}
            onSelectEvent={selectEvent}
            className="h-full w-full"
          />
        </div>

        {filtered.length === 0 ? (
          <p className="rounded-[var(--radius-lg)] bg-surface-accent/50 px-5 py-8 text-center type-body-sm text-text-secondary">
            Nothing matches that filter just now. Try All, or clear a category.
          </p>
        ) : otherEvents.length === 0 ? (
          <p className="type-body-sm text-text-secondary">
            That’s everything for this filter — today and top picks cover the
            lot.
          </p>
        ) : (
          <ul className="space-y-5">
            {otherEvents.map((event, index) => renderEventCard(event, index))}
          </ul>
        )}
      </section>

      <p className="type-caption text-center animate-fade-rise">
        Join and save are demo-only — nothing is booked for real.
      </p>
    </div>
  );
}
