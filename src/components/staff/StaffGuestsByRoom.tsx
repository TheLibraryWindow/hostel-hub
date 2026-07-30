"use client";

import { useEffect, useMemo, useState } from "react";
import { formatStayDate } from "@/lib/guest";
import {
  resolveGuestPhoto,
  subscribeGuestPhotos,
} from "@/data/demo/guest-photo-store";

export type StaffGuestRow = {
  stayId: string;
  travellerId: string;
  firstName: string;
  seedAvatarUrl?: string;
  roomId: string;
  roomName: string;
  bedId: string;
  bedLabel: string;
  checkIn: string;
  checkOut: string;
};

export type StaffBedInventory = {
  bedId: string;
  bedLabel: string;
  roomId: string;
  roomName: string;
};

type BedRow =
  | { kind: "occupied"; guest: StaffGuestRow }
  | {
      kind: "vacant";
      bedId: string;
      bedLabel: string;
      roomId: string;
      roomName: string;
    };

export function StaffGuestsByRoom({
  guests,
  beds,
}: {
  guests: StaffGuestRow[];
  beds: StaffBedInventory[];
}) {
  const rooms = useMemo(() => {
    const guestByBed = new Map(guests.map((g) => [g.bedId, g]));
    const map = new Map<
      string,
      { name: string; rows: BedRow[]; occupied: number; capacity: number }
    >();

    for (const bed of beds) {
      const guest = guestByBed.get(bed.bedId);
      const bucket =
        map.get(bed.roomId) ?? {
          name: bed.roomName,
          rows: [],
          occupied: 0,
          capacity: 0,
        };
      bucket.capacity += 1;
      if (guest) {
        bucket.occupied += 1;
        bucket.rows.push({ kind: "occupied", guest });
      } else {
        bucket.rows.push({
          kind: "vacant",
          bedId: bed.bedId,
          bedLabel: bed.bedLabel,
          roomId: bed.roomId,
          roomName: bed.roomName,
        });
      }
      map.set(bed.roomId, bucket);
    }

    return [...map.entries()]
      .map(([id, v]) => ({
        id,
        name: v.name,
        occupied: v.occupied,
        capacity: v.capacity,
        rows: v.rows.sort((a, b) => {
          const la = a.kind === "occupied" ? a.guest.bedLabel : a.bedLabel;
          const lb = b.kind === "occupied" ? b.guest.bedLabel : b.bedLabel;
          return la.localeCompare(lb);
        }),
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [guests, beds]);

  const vacantCount = beds.length - guests.length;

  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(rooms.map((r) => [r.id, true])),
  );
  const [, setTick] = useState(0);

  useEffect(() => subscribeGuestPhotos(() => setTick((n) => n + 1)), []);

  return (
    <div className="staff-room-list">
      <div className="staff-room-list__meta">
        <p>
          <strong>{guests.length}</strong> guests ·{" "}
          <strong>{beds.length}</strong> beds ·{" "}
          <strong>{vacantCount}</strong> vacant ·{" "}
          <strong>{rooms.length}</strong> rooms
        </p>
        <button
          type="button"
          className="staff-ops__ghost"
          onClick={() =>
            setOpen(Object.fromEntries(rooms.map((r) => [r.id, true])))
          }
        >
          Expand all
        </button>
      </div>

      {rooms.map((room) => {
        const isOpen = open[room.id] !== false;
        return (
          <section key={room.id} className="staff-room">
            <button
              type="button"
              className="staff-room__toggle"
              aria-expanded={isOpen}
              onClick={() =>
                setOpen((prev) => ({ ...prev, [room.id]: !isOpen }))
              }
            >
              <span>
                <span className="staff-room__name">{room.name}</span>
                <span className="staff-room__count">
                  {room.occupied}/{room.capacity} occupied
                  {room.capacity - room.occupied > 0
                    ? ` · ${room.capacity - room.occupied} vacant`
                    : ""}
                </span>
              </span>
              <span className="staff-room__chevron" aria-hidden>
                {isOpen ? "−" : "+"}
              </span>
            </button>
            {isOpen ? (
              <ul className="staff-room__beds">
                {room.rows.map((row) => {
                  if (row.kind === "vacant") {
                    return (
                      <li
                        key={row.bedId}
                        className="staff-bed-row staff-bed-row--vacant"
                      >
                        <div className="staff-bed-row__avatar staff-bed-row__avatar--empty">
                          <span>—</span>
                        </div>
                        <div className="staff-bed-row__main">
                          <p className="staff-bed-row__name">Vacant</p>
                          <p className="staff-bed-row__bed">{row.bedLabel}</p>
                        </div>
                        <div className="staff-bed-row__dates">
                          <p>Available</p>
                        </div>
                        <span className="staff-bed-row__badge staff-bed-row__badge--vacant">
                          Empty
                        </span>
                      </li>
                    );
                  }

                  const guest = row.guest;
                  const photo = resolveGuestPhoto(
                    guest.travellerId,
                    guest.seedAvatarUrl,
                  );
                  return (
                    <li key={guest.stayId} className="staff-bed-row">
                      <div className="staff-bed-row__avatar">
                        {photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={photo} alt="" />
                        ) : (
                          <span>{guest.firstName.slice(0, 1)}</span>
                        )}
                      </div>
                      <div className="staff-bed-row__main">
                        <p className="staff-bed-row__name">{guest.firstName}</p>
                        <p className="staff-bed-row__bed">{guest.bedLabel}</p>
                      </div>
                      <div className="staff-bed-row__dates">
                        <p>In {formatStayDate(guest.checkIn)}</p>
                        <p>Out {formatStayDate(guest.checkOut)}</p>
                      </div>
                      {!photo ? (
                        <span className="staff-bed-row__badge">No photo</span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
