import Link from "next/link";
import type { Hostel, Stay, Traveller } from "@/lib/types";
import { formatStayDate, mapsSearchUrl } from "@/lib/guest";

/** Light trip info shown before staff authorises check-in. */
export function PreCheckInTrip({
  hostel,
  stay,
  traveller,
}: {
  hostel: Hostel;
  stay: Stay;
  traveller: Traveller;
}) {
  const mapsUrl = mapsSearchUrl(hostel.address);

  return (
    <div className="guest-precheck animate-fade-rise">
      <p className="type-label text-accent-primary">Almost there</p>
      <h1 className="type-page mt-2">
        Welcome, {traveller.firstName}
      </h1>
      <p className="mt-3 type-body text-text-secondary max-w-prose">
        You&apos;re booked at <strong className="text-text-primary">{hostel.name}</strong>.
        Reception will unlock Wi‑Fi, door codes, Out, and People when they check
        you in — usually under a minute at the desk.
      </p>

      <section className="guest-precheck__card mt-8" aria-label="Trip details">
        <p className="type-label text-text-muted">Where</p>
        <p className="mt-2 type-card">{hostel.name}</p>
        <p className="mt-1 type-body-sm text-text-secondary">
          {hostel.neighbourhood}, {hostel.city}
        </p>
        <p className="mt-3 type-body-sm">{hostel.address}</p>
        <a
          href={mapsUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-4 inline-flex type-body-sm font-medium text-accent-primary underline underline-offset-2"
        >
          Open in maps
        </a>
      </section>

      <section className="guest-precheck__card mt-4" aria-label="When">
        <p className="type-label text-text-muted">When</p>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="type-caption text-text-muted">Check-in</dt>
            <dd className="type-body-sm font-medium">
              {formatStayDate(stay.checkIn)}
              {hostel.checkInTime ? ` · from ${hostel.checkInTime}` : ""}
            </dd>
          </div>
          <div>
            <dt className="type-caption text-text-muted">Check-out</dt>
            <dd className="type-body-sm font-medium">
              {formatStayDate(stay.checkOut)}
              {hostel.checkoutTime ? ` · by ${hostel.checkoutTime}` : ""}
            </dd>
          </div>
        </dl>
        <p className="mt-4 type-caption text-text-secondary">
          Reception {hostel.receptionHours}
          {hostel.receptionPhone ? ` · ${hostel.receptionPhone}` : ""}
        </p>
      </section>

      <div className="guest-precheck__status mt-8" role="status">
        <span className="guest-precheck__pulse" aria-hidden />
        <div>
          <p className="type-body-sm font-medium">Waiting for desk check-in</p>
          <p className="type-caption mt-1">
            Ask reception to tap Check in on your name — then refresh this page.
          </p>
        </div>
      </div>

      <p className="mt-8 type-caption text-text-muted">
        Already checked in?{" "}
        <Link href="/guest" className="underline underline-offset-2">
          Refresh House
        </Link>
      </p>
    </div>
  );
}
