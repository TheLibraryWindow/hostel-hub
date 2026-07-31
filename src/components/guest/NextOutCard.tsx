import Image from "next/image";
import Link from "next/link";
import { dealKindLabel, formatDayTime, formatPrice } from "@/lib/guest";
import type { HostelEvent } from "@/lib/types";

/** Dominant next-event module on House — one clear reason to step Out. */
export function NextOutCard({ event }: { event: HostelEvent }) {
  const href = event.deal
    ? `/guest/out?layer=deals&event=${encodeURIComponent(event.id)}`
    : `/guest/out?layer=happening&event=${encodeURIComponent(event.id)}`;

  return (
    <Link
      href={href}
      className="next-out animate-fade-rise block overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
      style={{ borderRadius: "var(--radius-xl)" }}
    >
      <article className="relative isolate min-h-[11.5rem] text-text-inverse">
        <Image
          src={event.coverImageUrl}
          alt=""
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 360px"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(180deg,rgba(11,47,54,0.15)_0%,rgba(11,47,54,0.82)_100%)]"
          aria-hidden
        />
        <div className="relative z-[1] flex h-full min-h-[11.5rem] flex-col justify-end p-4 sm:p-5">
          <p className="type-label text-accent-peach/95">
            {event.deal ? dealKindLabel(event.deal.kind) : "Next out"}
          </p>
          <h2 className="mt-1 type-card text-text-inverse">{event.title}</h2>
          <p className="mt-1 type-caption text-text-inverse/75">
            {event.deal
              ? event.deal.offerLabel
              : `${formatDayTime(event.startsAt)} · ${formatPrice(event.price, event.currency)}${event.location ? ` · ${event.location}` : ""}`}
          </p>
          <p className="mt-3 type-caption font-medium text-accent-primary">
            Open on Out →
          </p>
        </div>
      </article>
    </Link>
  );
}

export function NextOutFallback() {
  return (
    <Link
      href="/guest/out"
      className="mt-1 flex animate-fade-rise items-baseline justify-between gap-3 border-l-2 border-accent-secondary pl-4"
    >
      <div>
        <p className="type-label text-text-muted">When you&apos;re ready</p>
        <p className="mt-1 type-body-sm font-medium text-text-primary">
          Places, happenings and house deals around you
        </p>
      </div>
      <span className="shrink-0 type-caption font-medium text-accent-secondary">
        Out →
      </span>
    </Link>
  );
}
