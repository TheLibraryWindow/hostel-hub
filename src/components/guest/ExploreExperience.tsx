"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useDeferredValue, useMemo, useState } from "react";
import { StatusChip } from "@/components/ui/StatusChip";
import type {
  Hostel,
  Recommendation,
  RecommendationCategory,
} from "@/lib/types";

const ExploreMap = dynamic(
  () =>
    import("@/components/guest/ExploreMap").then((mod) => mod.ExploreMap),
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

type FilterId = "all" | RecommendationCategory;

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "food", label: "Food" },
  { id: "cafe", label: "Cafés" },
  { id: "culture", label: "Culture" },
  { id: "park", label: "Parks" },
  { id: "nightlife", label: "Nightlife" },
  { id: "hidden", label: "Hidden" },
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

function mapsUrl(place: Recommendation) {
  return `https://www.openstreetmap.org/directions?engine=fossgis_osrm_foot&route=${place.latitude}%2C${place.longitude}#map=16/${place.latitude}/${place.longitude}`;
}

function PlaceDetailCard({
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
          <StatusChip tone="neutral">
            {CATEGORY_LABELS[place.category]}
          </StatusChip>
          <StatusChip tone="neutral">
            {PRICE_MARKS[place.priceLevel - 1]}
          </StatusChip>
          {place.isPlaceholder ? (
            <StatusChip tone="info">Example</StatusChip>
          ) : null}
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
        <p className="mt-2 type-caption text-text-muted">
          {place.distanceLabel}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onToggleSave}
            className={`rounded-full px-4 py-2.5 type-caption font-medium transition-colors ${
              saved
                ? "bg-surface-inverse text-text-inverse"
                : "bg-surface-elevated text-text-primary ring-1 ring-border"
            }`}
            aria-pressed={saved}
          >
            {saved ? "Saved" : "Save"}
          </button>
          <a
            href={mapsUrl(place)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-accent-primary px-4 py-2.5 type-caption font-medium text-text-on-accent transition-colors hover:bg-accent-primary-hover"
          >
            Open in maps
          </a>
        </div>
      </div>
    </article>
  );
}

export function ExploreExperience({
  hostel,
  places,
}: {
  hostel: Hostel;
  places: Recommendation[];
}) {
  const [filter, setFilter] = useState<FilterId>("all");
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  const deferredFilter = useDeferredValue(filter);

  const filtered = useMemo(() => {
    if (deferredFilter === "all") return places;
    return places.filter((p) => p.category === deferredFilter);
  }, [places, deferredFilter]);

  const selected = useMemo(() => {
    if (!selectedPlaceId) return null;
    return filtered.find((p) => p.id === selectedPlaceId) ?? null;
  }, [filtered, selectedPlaceId]);

  function toggleSaved(id: string) {
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const sheetOpen = Boolean(selected);

  return (
    <div className="explore-experience">
      <div className="explore-experience__map">
        <ExploreMap
          hostel={hostel}
          places={filtered}
          selectedPlaceId={selected?.id ?? null}
          onSelectPlace={(id) =>
            setSelectedPlaceId((prev) => (prev === id ? null : id))
          }
          className="h-full w-full"
          bottomPadPx={sheetOpen ? 280 : 0}
        />
      </div>

      <div className="explore-experience__chrome">
        <header className="explore-experience__header">
          <p className="type-label text-text-muted">Explore Madrid</p>
          <h1 className="type-section">Around {hostel.neighbourhood}</h1>
        </header>

        <div
          className="explore-experience__filters"
          role="toolbar"
          aria-label="Filter places"
        >
          {FILTERS.map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setFilter(item.id);
                  setSelectedPlaceId(null);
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

      {selected ? (
        <>
          <button
            type="button"
            className="explore-detail__backdrop lg:hidden"
            aria-label="Dismiss place details"
            onClick={() => setSelectedPlaceId(null)}
          />
          <div className="explore-detail-slot explore-detail-slot--mobile lg:hidden">
            <PlaceDetailCard
              place={selected}
              saved={savedIds.has(selected.id)}
              onToggleSave={() => toggleSaved(selected.id)}
              onClose={() => setSelectedPlaceId(null)}
              layout="sheet"
            />
          </div>
          <aside className="explore-detail-slot explore-detail-slot--desktop hidden lg:block">
            <PlaceDetailCard
              place={selected}
              saved={savedIds.has(selected.id)}
              onToggleSave={() => toggleSaved(selected.id)}
              onClose={() => setSelectedPlaceId(null)}
              layout="panel"
            />
          </aside>
        </>
      ) : null}
    </div>
  );
}
