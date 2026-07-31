"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import type { OutSelection } from "@/components/guest/OutMap";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  dealBadgeLabels,
  formatDayTime,
  formatPrice,
  isSameLocalDay,
  isThisWeekend,
} from "@/lib/guest";
import { hasScoutedDeals } from "@/lib/plans";
import type {
  EventCategory,
  Hostel,
  HostelEvent,
  OutDeal,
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

export type OutLayer = "happening" | "deals" | "places";
type OutView = "map" | "list";

type PlaceFilter = "all" | RecommendationCategory;
type EventFilter =
  | "all"
  | "hostel"
  | "nearby"
  | "free"
  | "food"
  | "nightlife"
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

function byStartsAt(a: HostelEvent, b: HostelEvent) {
  return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
}

function DealChips({ deal }: { deal: OutDeal }) {
  return (
    <>
      {dealBadgeLabels(deal).map((label) => (
        <StatusChip
          key={label}
          tone={label === "Example deal" ? "info" : "accent"}
        >
          {label}
        </StatusChip>
      ))}
    </>
  );
}

function PlaceDetail({
  place,
  saved,
  onToggleSave,
  onClose,
  layout,
  showDeal,
}: {
  place: Recommendation;
  saved: boolean;
  onToggleSave: () => void;
  onClose: () => void;
  layout: "sheet" | "panel";
  showDeal: boolean;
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
          {showDeal && place.deal ? <DealChips deal={place.deal} /> : null}
        </div>
        <h2 className="mt-3 type-card">{place.name}</h2>
        <p className="mt-1.5 type-body-sm text-text-secondary">
          {place.shortDescription}
        </p>
        {showDeal && place.deal ? (
          <p className="mt-2 type-caption font-medium text-accent-secondary">
            {place.deal.offerLabel}
          </p>
        ) : null}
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
  showDeal,
}: {
  event: HostelEvent;
  joined: boolean;
  saved: boolean;
  onToggleJoin: () => void;
  onToggleSave: () => void;
  onClose: () => void;
  layout: "sheet" | "panel";
  showDeal: boolean;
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
          {showDeal && event.deal ? <DealChips deal={event.deal} /> : null}
        </div>
        <h2 className="mt-3 type-card">{event.title}</h2>
        <p className="mt-1.5 type-body-sm text-text-secondary">
          {event.description}
        </p>
        {showDeal && event.deal ? (
          <p className="mt-2 type-caption font-medium text-accent-secondary">
            {event.deal.offerLabel}
          </p>
        ) : null}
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

function ProDealsTeaser() {
  return (
    <div className="out-pro-teaser" role="status">
      <p className="type-label text-accent-primary">Available on Pro</p>
      <h2 className="mt-2 type-section">Scouted nights &amp; venue deals</h2>
      <p className="mt-2 type-body-sm text-text-secondary max-w-prose">
        HostelHub finds the nights and negotiates guest offers for Pro houses —
        tablao seats, set menus, partner entry. Your guests open them here on
        Out.
      </p>
      <p className="mt-3 type-caption text-text-muted">
        This demo hostel is on a lower plan in this view. The Garden sales demo
        runs as Pro.
      </p>
    </div>
  );
}

export function OutExperience({
  hostel,
  places,
  events,
  initialLayer = "happening",
  initialView = "map",
  initialEventId,
  initialPlaceId,
}: {
  hostel: Hostel;
  places: Recommendation[];
  events: HostelEvent[];
  initialLayer?: OutLayer;
  initialView?: OutView;
  initialEventId?: string;
  initialPlaceId?: string;
}) {
  const dealsEnabled = hasScoutedDeals(hostel.subscriptionTier);
  const resolvedInitial: OutLayer =
    initialLayer === "deals" && !dealsEnabled ? "happening" : initialLayer;

  const [layer, setLayer] = useState<OutLayer>(resolvedInitial);
  const [view, setView] = useState<OutView>(initialView);
  const [placeFilter, setPlaceFilter] = useState<PlaceFilter>("all");
  const [eventFilter, setEventFilter] = useState<EventFilter>("all");
  const [selection, setSelection] = useState<OutSelection>(() => {
    if (initialEventId) return { kind: "event", id: initialEventId };
    if (initialPlaceId) return { kind: "place", id: initialPlaceId };
    return null;
  });
  const [savedPlaceIds, setSavedPlaceIds] = useState<Set<string>>(new Set());
  const [joinedEventIds, setJoinedEventIds] = useState<Set<string>>(new Set());
  const [savedEventIds, setSavedEventIds] = useState<Set<string>>(new Set());

  const deferredPlaceFilter = useDeferredValue(placeFilter);
  const deferredEventFilter = useDeferredValue(eventFilter);

  useEffect(() => {
    const next =
      initialLayer === "deals" && !dealsEnabled ? "happening" : initialLayer;
    setLayer(next);
    setSelection(() => {
      if (initialEventId) return { kind: "event", id: initialEventId };
      if (initialPlaceId) return { kind: "place", id: initialPlaceId };
      return null;
    });
  }, [initialLayer, initialEventId, initialPlaceId, dealsEnabled]);

  const sortedEvents = useMemo(
    () =>
      [...events]
        .filter((e) => matchesEventFilter(e, deferredEventFilter))
        .sort(byStartsAt),
    [events, deferredEventFilter],
  );

  const filteredPlaces = useMemo(
    () =>
      deferredPlaceFilter === "all"
        ? places
        : places.filter((p) => p.category === deferredPlaceFilter),
    [places, deferredPlaceFilter],
  );

  const dealEvents = useMemo(
    () => sortedEvents.filter((e) => Boolean(e.deal)),
    [sortedEvents],
  );
  const dealPlaces = useMemo(
    () => filteredPlaces.filter((p) => Boolean(p.deal)),
    [filteredPlaces],
  );

  const mapEvents =
    layer === "places"
      ? []
      : layer === "deals"
        ? dealsEnabled
          ? dealEvents
          : []
        : sortedEvents;
  const mapPlaces =
    layer === "happening"
      ? []
      : layer === "deals"
        ? dealsEnabled
          ? dealPlaces
          : []
        : filteredPlaces;

  const tonightEvents = useMemo(
    () => sortedEvents.filter((e) => isSameLocalDay(e.startsAt)),
    [sortedEvents],
  );
  const nextEvent =
    tonightEvents[0] ??
    sortedEvents.find((e) => new Date(e.startsAt).getTime() >= Date.now()) ??
    null;

  const selectedPlace =
    selection?.kind === "place"
      ? (mapPlaces.find((p) => p.id === selection.id) ??
        filteredPlaces.find((p) => p.id === selection.id) ??
        null)
      : null;
  const selectedEvent =
    selection?.kind === "event"
      ? (mapEvents.find((e) => e.id === selection.id) ??
        sortedEvents.find((e) => e.id === selection.id) ??
        null)
      : null;

  const sheetOpen = Boolean(selectedPlace || selectedEvent);
  const showDealChrome = dealsEnabled;

  function switchLayer(next: OutLayer) {
    if (next === "deals" && !dealsEnabled) {
      setLayer("deals");
      setSelection(null);
      setView("list");
      return;
    }
    setLayer(next);
    setSelection(null);
  }

  const headerTitle =
    layer === "deals"
      ? "House deals & scouted nights"
      : layer === "happening"
        ? tonightEvents.length > 0
          ? `Tonight in ${hostel.neighbourhood}`
          : `Coming up in ${hostel.neighbourhood}`
        : `Around ${hostel.neighbourhood}`;

  const headerSub =
    layer === "deals"
      ? dealsEnabled
        ? "We find the nights; your guests get the deal."
        : "Pro hostels unlock curated venue offers here."
      : layer === "happening"
        ? tonightEvents.length > 0
          ? `${tonightEvents.length} on tonight — tap a pin or open the list.`
          : nextEvent
            ? `Next up: ${nextEvent.title}.`
            : "Hostel and nearby events on the map."
        : "Places worth leaving the house for.";

  const dockItems: (
    | { kind: "event"; item: HostelEvent }
    | { kind: "place"; item: Recommendation }
  )[] =
    layer === "places"
      ? filteredPlaces.slice(0, 6).map((item) => ({ kind: "place", item }))
      : layer === "deals" && dealsEnabled
        ? [
            ...dealEvents.slice(0, 4).map((item) => ({
              kind: "event" as const,
              item,
            })),
            ...dealPlaces.slice(0, 2).map((item) => ({
              kind: "place" as const,
              item,
            })),
          ]
        : (tonightEvents.length > 0 ? tonightEvents : sortedEvents.slice(0, 4)).map(
            (item) => ({ kind: "event" as const, item }),
          );

  const listEvents =
    layer === "deals" ? (dealsEnabled ? dealEvents : []) : sortedEvents;
  const listPlaces =
    layer === "deals"
      ? dealsEnabled
        ? dealPlaces
        : []
      : layer === "places"
        ? filteredPlaces
        : filteredPlaces.filter((p) => p.featured).slice(0, 3);

  return (
    <div className="explore-experience out-experience">
      <div className="explore-experience__map">
        <OutMap
          hostel={hostel}
          places={mapPlaces}
          events={mapEvents}
          selection={selection}
          onSelect={setSelection}
          className="h-full w-full"
          bottomPadPx={
            sheetOpen ? 300 : view === "map" && !sheetOpen ? 160 : 0
          }
          showPlaces={layer === "places" || (layer === "deals" && dealsEnabled)}
          showEvents={
            layer === "happening" || (layer === "deals" && dealsEnabled)
          }
        />
      </div>

      <div className="explore-experience__chrome out-experience__chrome">
        <header className="explore-experience__header out-experience__header animate-fade-rise">
          <div className="flex flex-wrap items-center gap-2">
            <p className="type-label text-text-muted">Out · {hostel.city}</p>
            {layer === "deals" && dealsEnabled ? (
              <StatusChip tone="accent">Pro</StatusChip>
            ) : null}
          </div>
          <h1 className="type-section">{headerTitle}</h1>
          <p className="mt-1 type-caption text-text-secondary">{headerSub}</p>
        </header>

        <div className="out-experience__toolbar animate-fade-rise">
          <div
            className="explore-experience__filters"
            role="tablist"
            aria-label="Out layers"
          >
            <button
              type="button"
              role="tab"
              aria-selected={layer === "happening"}
              className={`explore-chip ${layer === "happening" ? "explore-chip--active" : ""}`}
              onClick={() => switchLayer("happening")}
            >
              Happening
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={layer === "deals"}
              className={`explore-chip ${layer === "deals" ? "explore-chip--active" : ""}`}
              onClick={() => switchLayer("deals")}
            >
              Deals
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={layer === "places"}
              className={`explore-chip ${layer === "places" ? "explore-chip--active" : ""}`}
              onClick={() => switchLayer("places")}
            >
              Places
            </button>
          </div>

          <div
            className="out-view-toggle"
            role="group"
            aria-label="Map or list"
          >
            <button
              type="button"
              className={`explore-chip ${view === "map" ? "explore-chip--active" : ""}`}
              aria-pressed={view === "map"}
              onClick={() => setView("map")}
            >
              Map
            </button>
            <button
              type="button"
              className={`explore-chip ${view === "list" ? "explore-chip--active" : ""}`}
              aria-pressed={view === "list"}
              onClick={() => setView("list")}
            >
              List
            </button>
          </div>
        </div>

        {layer !== "deals" || dealsEnabled ? (
          <div
            className="explore-experience__filters"
            role="toolbar"
            aria-label={
              layer === "places" ? "Filter places" : "Filter events"
            }
          >
            {(layer === "places" ? PLACE_FILTERS : EVENT_FILTERS).map(
              (item) => {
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
              },
            )}
          </div>
        ) : null}
      </div>

      {view === "map" && !sheetOpen && !(layer === "deals" && !dealsEnabled) ? (
        <div className="out-dock" aria-label="Tonight and nearby">
          {dockItems.length === 0 ? (
            <p className="out-dock__empty type-caption text-text-secondary">
              Nothing matches that filter — try All.
            </p>
          ) : (
            <ul className="out-dock__rail">
              {dockItems.map((entry, i) => {
                if (entry.kind === "event") {
                  const event = entry.item;
                  const active =
                    selection?.kind === "event" && selection.id === event.id;
                  return (
                    <li key={`e-${event.id}`}>
                      <button
                        type="button"
                        className={`out-dock__card${active ? " out-dock__card--active" : ""}${i === 0 ? " out-dock__card--lead" : ""}`}
                        onClick={() =>
                          setSelection(
                            active ? null : { kind: "event", id: event.id },
                          )
                        }
                      >
                        <span className="out-dock__thumb">
                          <Image
                            src={event.coverImageUrl}
                            alt=""
                            fill
                            className="object-cover"
                            sizes="120px"
                          />
                        </span>
                        <span className="out-dock__copy">
                          {showDealChrome && event.deal ? (
                            <span className="out-dock__kicker">
                              {dealBadgeLabels(event.deal)[0]}
                            </span>
                          ) : (
                            <span className="out-dock__kicker">
                              {isSameLocalDay(event.startsAt)
                                ? "Tonight"
                                : formatDayTime(event.startsAt)}
                            </span>
                          )}
                          <span className="out-dock__title">{event.title}</span>
                          <span className="out-dock__meta">
                            {event.deal && showDealChrome
                              ? event.deal.offerLabel
                              : `${formatDayTime(event.startsAt)} · ${formatPrice(event.price, event.currency)}`}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                }
                const place = entry.item;
                const active =
                  selection?.kind === "place" && selection.id === place.id;
                return (
                  <li key={`p-${place.id}`}>
                    <button
                      type="button"
                      className={`out-dock__card${active ? " out-dock__card--active" : ""}`}
                      onClick={() =>
                        setSelection(
                          active ? null : { kind: "place", id: place.id },
                        )
                      }
                    >
                      <span className="out-dock__thumb">
                        <Image
                          src={place.imageUrl}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="120px"
                        />
                      </span>
                      <span className="out-dock__copy">
                        <span className="out-dock__kicker">
                          {showDealChrome && place.deal
                            ? dealBadgeLabels(place.deal)[0]
                            : CATEGORY_LABELS[place.category]}
                        </span>
                        <span className="out-dock__title">{place.name}</span>
                        <span className="out-dock__meta">
                          {place.deal && showDealChrome
                            ? place.deal.offerLabel
                            : place.distanceLabel}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {view === "list" || (layer === "deals" && !dealsEnabled) ? (
        <div className="out-list" aria-label="Out list">
          <div className="out-list__panel">
            {layer === "deals" && !dealsEnabled ? (
              <ProDealsTeaser />
            ) : (
              <>
                {layer !== "places" ? (
                  <section className="out-list__section">
                    <p className="type-label text-text-muted">
                      {layer === "deals"
                        ? "From the house · Pro"
                        : tonightEvents.length > 0
                          ? "Tonight"
                          : "Coming up"}
                    </p>
                    <h2 className="type-section mt-1">
                      {layer === "deals"
                        ? "Scouted nights & deals"
                        : "What’s on"}
                    </h2>
                    {listEvents.length === 0 ? (
                      <p className="out-list__empty mt-4" role="status">
                        Nothing matches that filter just now.
                      </p>
                    ) : (
                      <ul className="out-list__events mt-4">
                        {listEvents.map((event, i) => (
                          <li key={event.id}>
                            <button
                              type="button"
                              className={`out-list__event${i === 0 ? " out-list__event--lead" : ""}`}
                              onClick={() => {
                                setSelection({ kind: "event", id: event.id });
                                setView("map");
                              }}
                            >
                              <span className="out-list__event-media">
                                <Image
                                  src={event.coverImageUrl}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="(max-width: 768px) 100vw, 420px"
                                />
                              </span>
                              <span className="out-list__event-body">
                                <span className="flex flex-wrap gap-2">
                                  {showDealChrome && event.deal ? (
                                    <DealChips deal={event.deal} />
                                  ) : (
                                    <StatusChip tone="neutral">
                                      {isSameLocalDay(event.startsAt)
                                        ? "Tonight"
                                        : formatDayTime(event.startsAt)}
                                    </StatusChip>
                                  )}
                                  <StatusChip tone="accent">
                                    {formatPrice(event.price, event.currency)}
                                  </StatusChip>
                                </span>
                                <span className="mt-2 block type-card">
                                  {event.title}
                                </span>
                                <span className="mt-1 block type-caption text-text-secondary">
                                  {event.deal && showDealChrome
                                    ? event.deal.offerLabel
                                    : `${formatDayTime(event.startsAt)} · ${event.location}`}
                                </span>
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ) : null}

                {(layer === "places" ||
                  layer === "deals" ||
                  listPlaces.length > 0) &&
                !(layer === "happening" && listPlaces.length === 0) ? (
                  <section className="out-list__section mt-8">
                    <p className="type-label text-text-muted">
                      {layer === "deals" ? "Partner venues" : "Nearby"}
                    </p>
                    <h2 className="type-section mt-1">
                      {layer === "deals"
                        ? "Standing offers"
                        : "Places from the desk"}
                    </h2>
                    {listPlaces.length === 0 ? (
                      <p className="out-list__empty mt-4" role="status">
                        No places match that filter.
                      </p>
                    ) : (
                      <ul className="out-list__places mt-4">
                        {listPlaces.map((place) => (
                          <li key={place.id}>
                            <button
                              type="button"
                              className="out-list__place"
                              onClick={() => {
                                setSelection({ kind: "place", id: place.id });
                                setView("map");
                              }}
                            >
                              <span className="min-w-0">
                                <span className="type-body-sm font-semibold text-text-primary">
                                  {place.name}
                                </span>
                                <span className="mt-0.5 block type-caption text-text-secondary">
                                  {place.deal && showDealChrome
                                    ? place.deal.offerLabel
                                    : `${CATEGORY_LABELS[place.category]} · ${place.distanceLabel}`}
                                </span>
                              </span>
                              <span aria-hidden className="out-list__arrow">
                                →
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}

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
              showDeal={showDealChrome}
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
              showDeal={showDealChrome}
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
              showDeal={showDealChrome}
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
              showDeal={showDealChrome}
            />
          </aside>
        </>
      ) : null}
    </div>
  );
}
