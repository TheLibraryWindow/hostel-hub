import Link from "next/link";
import type { Hostel, Reservation, Stay } from "@/lib/types";
import { formatStayDate, mapsSearchUrl } from "@/lib/guest";
import { DEMO_HOSTEL_CODE } from "@/data/demo/credentials";

/**
 * Pre-arrival guest view — opened from the confirmation email link.
 * No stay PIN yet; house chapters stay locked until desk check-in.
 */
export function PreArrivalTrip({
  hostel,
  reservation,
  stay,
}: {
  hostel: Hostel;
  reservation: Reservation;
  stay: Stay | null;
}) {
  const mapsUrl = mapsSearchUrl(hostel.address);
  const checkedIn = stay?.status === "checked-in";
  const bedReady = stay?.status === "upcoming";

  return (
    <div className="guest-precheck animate-fade-rise">
      <div data-tour="trip-hero" className="w-full">
        <p className="type-label text-accent-primary">Your trip</p>
        <h1 className="type-page mt-2">
          Welcome, {reservation.guestName.split(" ")[0]}
        </h1>
        <p className="mt-3 type-body text-text-secondary max-w-prose">
          You&apos;re booked at{" "}
          <strong className="text-text-primary">{hostel.name}</strong>. This is
          your HostelHub trip page — address, dates, and reception. Your stay PIN
          arrives at the desk when you check in; Wi‑Fi, door notes, Out, and
          People unlock then.
        </p>
      </div>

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
              {formatStayDate(reservation.arrivalAt)}
              {hostel.checkInTime ? ` · from ${hostel.checkInTime}` : ""}
            </dd>
          </div>
          <div>
            <dt className="type-caption text-text-muted">Check-out</dt>
            <dd className="type-body-sm font-medium">
              {formatStayDate(reservation.departureAt)}
              {hostel.checkoutTime ? ` · by ${hostel.checkoutTime}` : ""}
            </dd>
          </div>
        </dl>
        <p className="mt-4 type-caption text-text-secondary">
          Reception {hostel.receptionHours}
          {hostel.receptionPhone ? ` · ${hostel.receptionPhone}` : ""}
        </p>
        <p className="mt-2 type-caption text-text-muted">
          Hostel code for unlock:{" "}
          <code className="text-text-primary">{hostel.code || DEMO_HOSTEL_CODE}</code>
        </p>
      </section>

      {checkedIn ? (
        <div className="guest-precheck__status mt-8" role="status">
          <span className="guest-precheck__pulse" aria-hidden />
          <div>
            <p className="type-body-sm font-medium">Checked in — unlock with your PIN</p>
            <p className="type-caption mt-1">
              Reception just handed you a six-digit stay PIN. Enter it to open
              House, Out, and People.
            </p>
            <Link
              href={`/guest/access?code=${encodeURIComponent(hostel.code)}`}
              className="mt-4 inline-flex bg-accent-primary px-4 py-2.5 font-semibold text-text-on-accent"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Enter stay PIN
            </Link>
          </div>
        </div>
      ) : bedReady ? (
        <div className="guest-precheck__status mt-8" role="status">
          <span className="guest-precheck__pulse" aria-hidden />
          <div>
            <p className="type-body-sm font-medium">Bed ready — PIN at the desk</p>
            <p className="type-caption mt-1">
              Reception has your bed. When they tap Check in, they&apos;ll give
              you the PIN that unlocks everything.
            </p>
          </div>
        </div>
      ) : (
        <div className="guest-precheck__status mt-8" role="status">
          <span className="guest-precheck__pulse" aria-hidden />
          <div>
            <p className="type-body-sm font-medium">Before you arrive</p>
            <p className="type-caption mt-1">
              No PIN yet — that&apos;s intentional. Sensitive stay details stay
              offline until you&apos;re at reception.
            </p>
          </div>
        </div>
      )}

      <section
        className="guest-precheck__card mt-8"
        aria-label="Locked until check-in"
        data-tour="trip-locked"
      >
        <p className="type-label text-text-muted">Opens after check-in</p>
        <ul className="mt-3 space-y-2 type-body-sm text-text-secondary">
          <li>Wi‑Fi and door / key notes</li>
          <li>House guide and tonight on Out</li>
          <li>People board and your traveller profile</li>
        </ul>
      </section>
    </div>
  );
}
