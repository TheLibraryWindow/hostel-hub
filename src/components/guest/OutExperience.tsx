"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useDeferredValue, useEffect, useState } from "react";
import type { OutSelection } from "@/components/guest/OutMap";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  formatDayTime,
  formatPrice,
  isSameLocalDay,
  isThisWeekend,
} from "@/lib/guest";
import type {
  EventCategory,
  Hostel,
  HostelEvent,
  Recommendation,
  RecommendationCategory,
} from "@/lib/types";

const OutMap = dynamic(
  () => import("@/components/guest/OutMap").then((mod) => mod.OutMap),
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

export type OutLayer = "places" | "happening";

type PlaceFilter = "all" | RecommendationCategory;
type EventFilter =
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

const PLACE_FILTERS: { id: PlaceFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "food", label: "Food" },
  { id: "cafe", label: "Cafés" },
  { id: "culture", label: "Culture" },
  { id: "park", label: "Parks" },
  { id: "nightlife", label: "Nightlife" },
  { id: "hidden", label: "Hidden" },
];

const EVENT_FILTERS: { id: EventFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "hostel", label: "At hostel" },
  { id: "nearby", label: "Near" },
  { id: "free", label: "Free" },
  { id: "food", label: "Food" },
  { id: "culture", label: "Culture" },
  { id: "nightlife", label: "Nightlife" },
  { id: "weekend", label: "Weekend" },
];

const CATEGORY_LABELS: Record<RecommendationCategory, string> = {
  food: "Food",
  cafe: "Café",
  culture: "Culture",
  park: "Park",
  nightlife: "Nightlife",
  essential: "Essential",
  hidden: "Hidden",
};

const PRICE_MARKS = ["€", "€€", "€€€", "€€€€"] as const;

function placeMapsUrl(place: Recommendation) {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${place.latitude}%2C${place.longitude}#map=16/${place.latitude}/${place.longitude}`;
}

function matchesEventFilter(event: HostelEvent, filter: EventFilter): boolean {
  if (filter === "all") return true;
  if (filter === "weekend") return isThisWeekend(event.startsAt);
  if (filter === "free") {
    return event.price === 0 || event.category.includes("free");
  }
  return event.category.includes(filter as EventCategory);
}

function PlaceDetail({
  place,
  saved,
  onToggleSave,
  onClose,
  layout,
}: {
  place: Recommendation;
  saved: boolean;
  onToggleSave: () => void;
  onClose: () => void;
  layout: "sheet" | "panel";
}) {
  return (
    <article
      className={
        layout === "panel"
          ? "explore-detail explore-detail--panel"
          : "explore-detail explore-detail--sheet"
      }
    >
      <div className="explore-detail__media">
        <Image
          src={place.imageUrl}
          alt=""
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 360px, 100vw"
        />
        <button
          type="button"
          onClick={onClose}
          className="explore-detail__close"
          aria-label="Close place details"
        >
          ×
        </button>
      </div>
      <div className="explore-detail__body">
        <div className="flex flex-wrap gap-2">
          <StatusChip tone="neutral">{CATEGORY_LABELS[place.category]}</StatusChip>
          <StatusChip tone="neutral">
            {PRICE_MARKS[place.priceLevel - 1]}
          </StatusChip>
        </div>
        <h2 className="mt-3 type-card">{place.name}</h2>
        <p className="mt-1.5 type-body-sm text-text-secondary">
          {place.shortDescription}
        </p>
        {place.hostelNote ? (
          <p className="mt-2 type-caption text-accent-primary">
            {place.hostelNote}
          </p>
        ) : null}
        <p className="mt-2 type-caption text-text-muted">{place.distanceLabel}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleSave}
            className={`px-4 py-2.5 type-caption font-medium transition-colors ${
              saved
                ? "bg-surface-inverse text-text-inverse"
                : "bg-surface-elevated text-text-primary ring-1 ring-border"
            }`}
            style={{ borderRadius: "var(--radius-control)" }}
            aria-pressed={saved}
          >
            {saved ? "Saved" : "Save"}
          </button>
          <a
            href={placeMapsUrl(place)}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-accent-primary px-4 py-2.5 type-caption font-medium text-text-on-accent"
            style={{ borderRadius: "var(--radius-control)" }}
          >
            Open in maps
          </a>
        </div>
      </div>
    </article>
  );
}

function EventDetail({
  event,
  joined,
  saved,
  onToggleJoin,
  onToggleSave,
  onClose,
  layout,
}: {
  event: HostelEvent;
  joined: boolean;
  saved: boolean;
  onToggleJoin: () => void;
  onToggleSave: () => void;
  onClose: () => void;
  layout: "sheet" | "panel";
}) {
  return (
    <article
      className={
        layout === "panel"
          ? "explore-detail explore-detail--panel"
          : "explore-detail explore-detail--sheet"
      }
    >
      <div className="explore-detail__media">
        <Image
          src={event.coverImageUrl}
          alt=""
          fill
          className="object-cover"
          sizes="(min-width: 1024px) 360px, 100vw"
        />
        <button
          type="button"
          onClick={onClose}
          className="explore-detail__close"
          aria-label="Close event details"
        >
          ×
        </button>
      </div>
      <div className="explore-detail__body">
        <div className="flex flex-wrap gap-2">
          <StatusChip tone="accent">
            {formatPrice(event.price, event.currency)}
          </StatusChip>
          <StatusChip tone="neutral">{formatDayTime(event.startsAt)}</StatusChip>
        </div>
        <h2 className="mt-3 type-card">{event.title}</h2>
        <p className="mt-1.5 type-body-sm text-text-secondary">
          {event.description}
        </p>
        <p className="mt-2 type-caption text-text-muted">
          {event.location}
          {event.distanceLabel ? ` · ${event.distanceLabel}` : ""}
          {" · "}Hosted by {event.hostName}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleJoin}
            className={`px-4 py-2.5 type-caption font-medium transition-colors ${
              joined
                ? "bg-accent-secondary-soft text-accent-secondary"
                : "bg-accent-primary text-text-on-accent"
            }`}
            style={{ borderRadius: "var(--radius-control)" }}
          >
            {joined ? "Joined · demo" : "Join · demo"}
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            className={`px-4 py-2.5 type-caption font-medium ring-1 transition-colors ${
              saved
                ? "bg-accent-primary-soft text-accent-primary-hover ring-accent-primary/30"
                : "bg-surface-elevated text-text-secondary ring-border"
            }`}
            style={{ borderRadius: "var(--radius-control)" }}
          >
            {saved ? "Saved · demo" : "Save"}
          </button>
        </div>
        <p className="mt-3 type-caption">Join and save are demo-only.</p>
      </div>
    </article>
  );
}

export function OutExperience({
  hostel,
  places,
  events,
  initialLayer = "places",
}: {
  hostel: Hostel;
  places: Recommendation[];
  events: HostelEvent[];
  initialLayer?: OutLayer;
}) {
  const [layer, setLayer] = useState<OutLayer>(initialLayer);
  const [placeFilter, setPlaceFilter] = useState<PlaceFilter>("all");
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");
  const [selection, setSelection] = useState<OutSelection>(null);
  const [savedPlaceIds, setSavedPlaceIds] = useState<Set<string>>(new Set());
  const [joinedEventIds, setJoinedEventIds] = useState<Set<string>>(new Set());
  const [savedEventIds, setSavedEventIds] = useState<Set<string>>(new Set());

  const deferredPlaceFilter = useDeferredValue(placeFilter);
  const deferredEventFilter = useDeferredValue(eventFilter);

  useEffect(() => {
    setLayer(initialLayer);
    setSelection(null);
  }, [initialLayer]);

  const filteredPlaces =
    deferredPlaceFilter === "all"
      ? places
      : places.filter((p) => p.category === deferredPlaceFilter);

  const filteredEvents = events
    .filter((e) => matchesEventFilter(e, deferredEventFilter))
    .sort(
      (a, b) =>
        new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );

  const selectedPlace =
    selection?.kind === "place"
      ? (filteredPlaces.find((p) => p.id === selection.id) ?? null)
      : null;
  const selectedEvent =
    selection?.kind === "event"
      ? (filteredEvents.find((e) => e.id === selection.id) ?? null)
      : null;

  const sheetOpen = Boolean(selectedPlace || selectedEvent);
  const todayCount = filteredEvents.filter((e) =>
    isSameLocalDay(e.startsAt),
  ).length;

  function switchLayer(next: OutLayer) {
    setLayer(next);
    setSelection(null);
  }

  return (
    <div className="explore-experience">
      <div className="explore-experience__map">
        <OutMap
          hostel={hostel}
          places={filteredPlaces}
          events={filteredEvents}
          selection={selection}
          onSelect={setSelection}
          className="h-full w-full"
          bottomPadPx={sheetOpen ? 300 : 0}
          showPlaces={layer === "places"}
          showEvents={layer === "happening"}
        />
      </div>

      <div className="explore-experience__chrome">
        <header className="explore-experience__header">
          <p className="type-label text-text-muted">Out · {hostel.city}</p>
          <h1 className="type-section">Around {hostel.neighbourhood}</h1>
          <p className="mt-1 type-caption text-text-secondary">
            {layer === "places"
              ? "Places worth leaving the house for."
              : todayCount > 0
                ? `${todayCount} happening today — tap a pin.`
                : "Hostel and nearby events on the map."}
          </p>
        </header>

        <div
          className="explore-experience__filters"
          role="tablist"
          aria-label="Out layers"
        >
          <button
            type="button"
            role="tab"
            aria-selected={layer === "places"}
            className={`explore-chip ${layer === "places" ? "explore-chip--active" : ""}`}
            onClick={() => switchLayer("places")}
          >
            Places
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={layer === "happening"}
            className={`explore-chip ${layer === "happening" ? "explore-chip--active" : ""}`}
            onClick={() => switchLayer("happening")}
          >
            Happening
          </button>
        </div>

        <div
          className="explore-experience__filters"
          role="toolbar"
          aria-label={layer === "places" ? "Filter places" : "Filter events"}
        >
          {(layer === "places" ? PLACE_FILTERS : EVENT_FILTERS).map((item) => {
            const active =
              layer === "places"
                ? placeFilter === item.id
                : eventFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (layer === "places") {
                    setPlaceFilter(item.id as PlaceFilter);
                  } else {
                    setEventFilter(item.id as EventFilter);
                  }
                  setSelection(null);
                }}
                className={`explore-chip ${active ? "explore-chip--active" : ""}`}
                aria-pressed={active}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {selectedPlace ? (
        <>
          <button
            type="button"
            className="explore-detail__backdrop explore-detail__backdrop--phone"
            aria-label="Dismiss place details"
            onClick={() => setSelection(null)}
          />
          <div className="explore-detail-slot explore-detail-slot--mobile">
            <PlaceDetail
              place={selectedPlace}
              saved={savedPlaceIds.has(selectedPlace.id)}
              onToggleSave={() =>
                setSavedPlaceIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(selectedPlace.id)) next.delete(selectedPlace.id);
                  else next.add(selectedPlace.id);
                  return next;
                })
              }
              onClose={() => setSelection(null)}
              layout="sheet"
            />
          </div>
          <aside className="explore-detail-slot explore-detail-slot--desktop">
            <PlaceDetail
              place={selectedPlace}
              saved={savedPlaceIds.has(selectedPlace.id)}
              onToggleSave={() =>
                setSavedPlaceIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(selectedPlace.id)) next.delete(selectedPlace.id);
                  else next.add(selectedPlace.id);
                  return next;
                })
              }
              onClose={() => setSelection(null)}
              layout="panel"
            />
          </aside>
        </>
      ) : null}

      {selectedEvent ? (
        <>
          <button
            type="button"
            className="explore-detail__backdrop explore-detail__backdrop--phone"
            aria-label="Dismiss event details"
            onClick={() => setSelection(null)}
          />
          <div className="explore-detail-slot explore-detail-slot--mobile">
            <EventDetail
              event={selectedEvent}
              joined={joinedEventIds.has(selectedEvent.id)}
              saved={savedEventIds.has(selectedEvent.id)}
              onToggleJoin={() =>
                setJoinedEventIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(selectedEvent.id)) next.delete(selectedEvent.id);
                  else next.add(selectedEvent.id);
                  return next;
                })
              }
              onToggleSave={() =>
                setSavedEventIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(selectedEvent.id)) next.delete(selectedEvent.id);
                  else next.add(selectedEvent.id);
                  return next;
                })
              }
              onClose={() => setSelection(null)}
              layout="sheet"
            />
          </div>
          <aside className="explore-detail-slot explore-detail-slot--desktop">
            <EventDetail
              event={selectedEvent}
              joined={joinedEventIds.has(selectedEvent.id)}
              saved={savedEventIds.has(selectedEvent.id)}
              onToggleJoin={() =>
                setJoinedEventIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(selectedEvent.id)) next.delete(selectedEvent.id);
                  else next.add(selectedEvent.id);
                  return next;
                })
              }
              onToggleSave={() =>
                setSavedEventIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(selectedEvent.id)) next.delete(selectedEvent.id);
                  else next.add(selectedEvent.id);
                  return next;
                })
              }
              onClose={() => setSelection(null)}
              layout="panel"
            />
          </aside>
        </>
      ) : null}
    </div>
  );
}
