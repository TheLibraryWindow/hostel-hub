import { StatusChip } from "@/components/ui/StatusChip";
import type { Bed, Hostel, Room, Stay } from "@/lib/types";

export function StaySummary({
  hostel,
  room,
  bed,
  stay,
  nightsRemaining,
}: {
  hostel: Hostel;
  room: Room;
  bed: Bed;
  stay: Stay;
  nightsRemaining: number;
}) {
  const showRoom = !stay.hideRoomFromGuest;

  return (
    <section
      aria-label="Your stay"
      className="rounded-[var(--radius-xl)] bg-surface-elevated/90 px-5 py-4 shadow-soft ring-1 ring-border/60"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="type-label text-text-muted">Your stay</p>
          <h2 className="mt-1 type-card">
            {hostel.name}
            <span className="text-text-secondary"> · {hostel.city}</span>
          </h2>
        </div>
        <StatusChip tone="success">Checked in</StatusChip>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {showRoom ? (
          <>
            <div>
              <dt className="type-caption">Room</dt>
              <dd className="mt-0.5 type-body-sm font-medium">{room.name}</dd>
            </div>
            <div>
              <dt className="type-caption">Bed</dt>
              <dd className="mt-0.5 type-body-sm font-medium">{bed.label}</dd>
            </div>
          </>
        ) : (
          <div className="col-span-2">
            <dt className="type-caption">Room</dt>
            <dd className="mt-0.5 type-body-sm font-medium">Hidden by hostel</dd>
          </div>
        )}
        <div>
          <dt className="type-caption">Nights left</dt>
          <dd className="mt-0.5 type-body-sm font-medium">
            {nightsRemaining === 0
              ? "Check-out today"
              : `${nightsRemaining} night${nightsRemaining === 1 ? "" : "s"}`}
          </dd>
        </div>
        <div>
          <dt className="type-caption">Check-out</dt>
          <dd className="mt-0.5 type-body-sm font-medium">{hostel.checkoutTime}</dd>
        </div>
      </dl>
    </section>
  );
}
