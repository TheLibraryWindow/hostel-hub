"use client";

import Image from "next/image";
import Link from "next/link";
import { StatusChip } from "@/components/ui/StatusChip";
import { formatDayTime, formatPrice } from "@/lib/guest";
import type { EventCategory, HostelEvent } from "@/lib/types";

const CATEGORY_LABEL: Partial<Record<EventCategory, string>> = {
  hostel: "At hostel",
  nearby: "Near",
  free: "Free",
  food: "Food",
  culture: "Culture",
  nightlife: "Nightlife",
  tours: "Tours",
  outdoors: "Outdoors",
};

export function EventCard({
  event,
  compact = false,
  selected = false,
  joined = false,
  saved = false,
  onSelect,
  onToggleJoin,
  onToggleSave,
}: {
  event: HostelEvent;
  compact?: boolean;
  selected?: boolean;
  joined?: boolean;
  saved?: boolean;
  onSelect?: () => void;
  onToggleJoin?: () => void;
  onToggleSave?: () => void;
}) {
  const categoryLabels = event.category
    .map((c) => CATEGORY_LABEL[c])
    .filter(Boolean)
    .slice(0, 3);

  const media = (
    <>
      <Image
        src={event.coverImageUrl}
        alt=""
        fill
        className="object-cover"
        sizes="(max-width: 512px) 100vw, 512px"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
      <div className="absolute bottom-3 left-3 right-3 flex flex-wrap gap-2">
        <StatusChip tone="accent">
          {formatPrice(event.price, event.currency)}
        </StatusChip>
        {event.spacesRemaining <= 6 ? (
          <StatusChip tone="warning">
            {event.spacesRemaining} spaces left
          </StatusChip>
        ) : null}
      </div>
    </>
  );

  return (
    <article
      className={`overflow-hidden rounded-[var(--radius-xl)] bg-surface-elevated shadow-soft transition-[box-shadow,ring] ${
        selected
          ? "ring-2 ring-accent-primary shadow-lift"
          : "ring-1 ring-border/60"
      }`}
    >
      {onSelect ? (
        <button
          type="button"
          className={`relative block w-full text-left ${compact ? "aspect-[16/9]" : "aspect-[5/3]"}`}
          onClick={onSelect}
          aria-pressed={selected}
          aria-label={`${event.title}, ${formatDayTime(event.startsAt)}`}
        >
          {media}
        </button>
      ) : (
        <div
          className={`relative ${compact ? "aspect-[16/9]" : "aspect-[5/3]"}`}
        >
          {media}
        </div>
      )}
      <div className="px-5 py-4">
        <p className="type-label text-text-muted">
          {formatDayTime(event.startsAt)}
        </p>
        <h3 className="mt-1 type-card">{event.title}</h3>
        <p className="mt-2 type-body-sm text-text-secondary line-clamp-2">
          {event.description}
        </p>
        {categoryLabels.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {categoryLabels.map((label) => (
              <span
                key={label}
                className="rounded-full bg-surface-accent px-2.5 py-1 type-caption text-text-secondary"
              >
                {label}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-4 flex items-start justify-between gap-3">
          <p className="type-caption">
            {event.location}
            {event.distanceLabel ? ` · ${event.distanceLabel}` : ""}
            {onToggleJoin || onToggleSave ? (
              <span className="mt-0.5 block text-text-muted">
                Hosted by {event.hostName}
              </span>
            ) : null}
          </p>
          {!onToggleJoin && !onToggleSave ? (
            <Link
              href="/guest/out?layer=happening"
              className="shrink-0 bg-accent-primary px-3.5 py-2 text-sm font-medium text-text-on-accent transition-colors hover:bg-accent-primary-hover"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              View
            </Link>
          ) : null}
        </div>
        {event.attendeePreview.length > 0 ? (
          <p className="mt-3 type-caption">
            {event.attendeePreview.map((a) => a.firstName).join(", ")}
            {event.attendeePreview.length >= 2
              ? " and others are going"
              : " is going"}
          </p>
        ) : null}
        {onToggleJoin || onToggleSave ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {onToggleJoin ? (
              <button
                type="button"
                onClick={onToggleJoin}
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                  joined
                    ? "bg-accent-secondary-soft text-accent-secondary"
                    : "bg-accent-primary text-text-on-accent hover:bg-accent-primary-hover"
                }`}
              >
                {joined ? "Joined · demo" : "Join · demo"}
              </button>
            ) : null}
            {onToggleSave ? (
              <button
                type="button"
                onClick={onToggleSave}
                className={`rounded-full px-3.5 py-2 text-sm font-medium transition-colors ring-1 ${
                  saved
                    ? "bg-accent-primary-soft text-accent-primary-hover ring-accent-primary/30"
                    : "bg-surface-elevated text-text-secondary ring-border hover:text-text-primary"
                }`}
              >
                {saved ? "Saved · demo" : "Save"}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </article>
  );
}
