import Image from "next/image";
import Link from "next/link";
import { StatusChip } from "@/components/ui/StatusChip";
import type { Recommendation } from "@/lib/types";

const priceMarks = ["€", "€€", "€€€", "€€€€"] as const;

export function FeaturedExperience({
  place,
  compact = false,
}: {
  place: Recommendation;
  /** Shorter media for House aside / dense layouts */
  compact?: boolean;
}) {
  return (
    <article className="overflow-hidden rounded-[var(--radius-xl)] bg-surface-inverse text-text-inverse shadow-lift">
      <div
        className={`featured-experience__media relative${compact ? " featured-experience__media--compact" : " aspect-[4/5] min-h-[22rem] sm:aspect-[5/4] sm:min-h-0"}`}
      >
        <Image
          src={place.imageUrl}
          alt=""
          fill
          priority
          className="object-cover"
          sizes="(max-width: 512px) 100vw, 512px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
          <div className="flex flex-wrap gap-2">
            <StatusChip tone="accent">Tonight’s pick</StatusChip>
            <StatusChip tone="neutral">{priceMarks[place.priceLevel - 1]}</StatusChip>
            {place.isPlaceholder ? (
              <StatusChip tone="info">Example place</StatusChip>
            ) : null}
          </div>
          <h2 className="mt-4 type-section text-text-inverse">{place.name}</h2>
          <p className="mt-2 max-w-md type-body-sm text-text-inverse/85">
            {place.shortDescription}
          </p>
          {place.hostelNote ? (
            <p className="mt-3 type-caption text-accent-peach">{place.hostelNote}</p>
          ) : null}
          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="type-caption text-text-inverse/70">{place.distanceLabel}</p>
            <Link
              href="/guest/out"
              className="rounded-[var(--radius-control)] bg-surface-elevated px-4 py-2.5 text-sm font-medium text-text-primary transition-transform hover:scale-[1.02]"
            >
              See it on Out
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
