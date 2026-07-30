import { StatusChip } from "@/components/ui/StatusChip";
import type { Bed, Hostel, Room, Stay, Traveller } from "@/lib/types";

export function RoomCard({
  hostel,
  traveller,
  room,
  bed,
  stay,
  checkoutDateLabel,
}: {
  hostel: Hostel;
  traveller: Traveller;
  room: Room;
  bed: Bed;
  stay: Stay;
  checkoutDateLabel: string;
}) {
  const showRoom = !stay.hideRoomFromGuest;

  return (
    <article
      aria-label="Digital room card"
      className="overflow-hidden rounded-[var(--radius-xl)] bg-surface-inverse text-text-inverse shadow-lift"
    >
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="type-label text-accent-peach/90">Room card</p>
            <h2 className="mt-1.5 font-[family-name:var(--font-fraunces)] text-xl tracking-tight text-text-inverse sm:text-2xl">
              {hostel.name}
            </h2>
          </div>
          <StatusChip tone="success">Guest</StatusChip>
        </div>

        <div className="mt-5 flex items-end justify-between gap-3">
          <p className="type-section text-text-inverse">{traveller.firstName}</p>
          <p className="type-caption text-text-inverse/60 text-right">
            Out {checkoutDateLabel}
            <br />
            {hostel.checkoutTime}
          </p>
        </div>

        <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 type-body-sm text-text-inverse/85">
          {showRoom ? (
            <>
              <div>
                <dt className="sr-only">Room</dt>
                <dd>{room.name}</dd>
              </div>
              <div>
                <dt className="sr-only">Bed</dt>
                <dd>{bed.label}</dd>
              </div>
            </>
          ) : (
            <dd>Room at reception</dd>
          )}
        </dl>
      </div>

      <div className="flex items-center gap-3 border-t border-white/10 bg-black/20 px-5 py-3">
        <PortalCodeMark code={hostel.code} />
        <p className="type-caption text-text-inverse/70">
          <span className="font-medium text-text-inverse">{hostel.code}</span>
          {" · "}
          Save this screen · not a wallet pass
        </p>
      </div>
    </article>
  );
}

function PortalCodeMark({ code }: { code: string }) {
  const cells = hashPattern(code, 36);

  return (
    <div
      className="grid h-11 w-11 shrink-0 grid-cols-6 gap-px rounded-md bg-surface-elevated p-1"
      aria-hidden
    >
      {cells.map((on, i) => (
        <span
          key={i}
          className={`rounded-[0.5px] ${on ? "bg-surface-inverse" : "bg-transparent"}`}
        />
      ))}
    </div>
  );
}

function hashPattern(seed: string, length: number): boolean[] {
  let h = 0;
  for (let i = 0; i < seed.length; i += 1) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return Array.from({ length }, (_, i) => {
    h = (h * 1664525 + 1013904223 + i) >>> 0;
    return h % 3 !== 0;
  });
}
