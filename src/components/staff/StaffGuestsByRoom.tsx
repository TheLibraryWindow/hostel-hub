"use client";

import { useActionState, useEffect, useMemo, useState } from "react";
import { formatStayDate } from "@/lib/guest";
import {
  resolveGuestPhoto,
  subscribeGuestPhotos,
} from "@/data/demo/guest-photo-store";
import {
  authoriseGuestCheckIn,
  checkoutStaffStay,
  revokeStaffStay,
  updateStaffGuestProfile,
  updateStaffStayFolio,
  type StaffFormState,
} from "@/lib/staff-actions";
import type { StayPaymentStatus } from "@/lib/types";

export type StaffPastStaySummary = {
  stayId: string;
  checkIn: string;
  checkOut: string;
  balanceDue: number;
  paymentStatus: StayPaymentStatus;
  folioNote?: string;
};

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
  status: "upcoming" | "checked-in" | "checked-out";
  demoPin: string;
  deskNotes?: string;
  tags?: string[];
  blacklisted?: boolean;
  blacklistReason?: string;
  totalCharge: number;
  paidAmount: number;
  balanceDue: number;
  paymentStatus: StayPaymentStatus;
  folioNote?: string;
  pastStays: StaffPastStaySummary[];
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

const checkInInitial: StaffFormState = {};

function formatEur(amount: number): string {
  return new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency: "EUR",
  }).format(amount);
}

function FolioBadge({ guest }: { guest: StaffGuestRow }) {
  if (guest.paymentStatus === "comped") {
    return (
      <span className="staff-folio-badge staff-folio-badge--comped">Comped</span>
    );
  }
  if (guest.balanceDue > 0) {
    return (
      <span className="staff-folio-badge staff-folio-badge--due">
        Due {formatEur(guest.balanceDue)}
      </span>
    );
  }
  if (guest.totalCharge > 0) {
    return (
      <span className="staff-folio-badge staff-folio-badge--paid">Paid</span>
    );
  }
  return null;
}

function CheckInButton({ stayId }: { stayId: string }) {
  const [state, action, pending] = useActionState(
    authoriseGuestCheckIn,
    checkInInitial,
  );
  return (
    <form action={action} className="staff-bed-row__actions">
      <input type="hidden" name="stayId" value={stayId} />
      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary staff-bed-row__checkin"
      >
        {pending ? "Checking in…" : "Check in"}
      </button>
      {state.error ? (
        <span className="type-caption text-error">{state.error}</span>
      ) : null}
      {state.success ? (
        <span className="type-caption text-success">{state.success}</span>
      ) : null}
    </form>
  );
}

function CheckoutStayButton({ stayId }: { stayId: string }) {
  const [state, action, pending] = useActionState(
    checkoutStaffStay,
    checkInInitial,
  );
  return (
    <form action={action} className="staff-bed-row__actions">
      <input type="hidden" name="stayId" value={stayId} />
      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary staff-bed-row__checkin"
      >
        {pending ? "Checking out…" : "Check out"}
      </button>
      {state.error ? (
        <span className="type-caption text-error">{state.error}</span>
      ) : null}
      {state.success ? (
        <span className="type-caption text-success">{state.success}</span>
      ) : null}
    </form>
  );
}

function RevokeStayButton({ stayId }: { stayId: string }) {
  const [state, action, pending] = useActionState(
    revokeStaffStay,
    checkInInitial,
  );
  return (
    <form action={action}>
      <input type="hidden" name="stayId" value={stayId} />
      <button type="submit" disabled={pending} className="staff-ops__ghost">
        {pending ? "Revoking…" : "Revoke PIN"}
      </button>
      {state.error ? (
        <span className="type-caption text-error">{state.error}</span>
      ) : null}
      {state.success ? (
        <span className="type-caption text-success">{state.success}</span>
      ) : null}
    </form>
  );
}

function GuestDetailPanel({
  guest,
  onClose,
}: {
  guest: StaffGuestRow;
  onClose: () => void;
}) {
  const [profileState, profileAction, profilePending] = useActionState(
    updateStaffGuestProfile,
    checkInInitial,
  );
  const [folioState, folioAction, folioPending] = useActionState(
    updateStaffStayFolio,
    checkInInitial,
  );

  return (
    <aside
      className="staff-guest-detail"
      aria-label={`Guest ${guest.firstName}`}
      data-tour="staff-guest-detail"
    >
      <div className="staff-guest-detail__head">
        <div>
          <p className="staff-kicker">Guest file</p>
          <h2 className="staff-title">{guest.firstName}</h2>
          <p className="type-caption">
            {guest.roomName} · {guest.bedLabel}
          </p>
        </div>
        <button type="button" className="staff-ops__ghost" onClick={onClose}>
          Close
        </button>
      </div>

      {guest.blacklisted ? (
        <p className="staff-guest-detail__alert" role="alert">
          Watchlist
          {guest.blacklistReason ? ` — ${guest.blacklistReason}` : ""}
        </p>
      ) : null}

      <section className="staff-guest-detail__section">
        <h3 className="staff-guest-detail__label">This stay · folio</h3>
        <p className="type-caption mb-2">
          {formatEur(guest.paidAmount)} paid of {formatEur(guest.totalCharge)}
          {guest.balanceDue > 0
            ? ` · ${formatEur(guest.balanceDue)} still due`
            : guest.paymentStatus === "comped"
              ? " · comped"
              : " · settled"}
        </p>
        <form action={folioAction} className="staff-guest-detail__form">
          <input type="hidden" name="stayId" value={guest.stayId} />
          <label className="staff-field">
            <span>Total (€)</span>
            <input
              name="totalCharge"
              type="number"
              min={0}
              step={0.01}
              defaultValue={guest.totalCharge}
              className="staff-input"
            />
          </label>
          <label className="staff-field">
            <span>Paid (€)</span>
            <input
              name="paidAmount"
              type="number"
              min={0}
              step={0.01}
              defaultValue={guest.paidAmount}
              className="staff-input"
            />
          </label>
          <label className="staff-field staff-field--full">
            <span>Folio note</span>
            <input
              name="folioNote"
              defaultValue={guest.folioNote ?? ""}
              className="staff-input"
              placeholder="Towel fee, deposit…"
            />
          </label>
          <div className="staff-guest-detail__folio-actions">
            <button
              type="submit"
              disabled={folioPending}
              className="staff-ops__primary"
            >
              {folioPending ? "Saving…" : "Save folio"}
            </button>
            <button
              type="submit"
              name="markPaid"
              value="1"
              disabled={folioPending}
              className="staff-ops__ghost"
            >
              Mark paid
            </button>
            <button
              type="submit"
              name="comped"
              value="1"
              disabled={folioPending}
              className="staff-ops__ghost"
            >
              Comp
            </button>
          </div>
          {folioState.error ? (
            <p className="type-caption text-error">{folioState.error}</p>
          ) : null}
          {folioState.success ? (
            <p className="type-caption text-success">{folioState.success}</p>
          ) : null}
        </form>
      </section>

      <section className="staff-guest-detail__section">
        <h3 className="staff-guest-detail__label">History & desk notes</h3>
        {guest.pastStays.length > 0 ? (
          <ul className="staff-guest-detail__past">
            {guest.pastStays.map((past) => (
              <li key={past.stayId}>
                <span>
                  {formatStayDate(past.checkIn)} → {formatStayDate(past.checkOut)}
                </span>
                <span>
                  {past.paymentStatus === "paid"
                    ? "Paid"
                    : past.balanceDue > 0
                      ? `Due ${formatEur(past.balanceDue)}`
                      : past.paymentStatus}
                </span>
                {past.folioNote ? (
                  <span className="staff-guest-detail__past-note">
                    {past.folioNote}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="type-caption mb-2">No previous stays on file.</p>
        )}
        <form action={profileAction} className="staff-guest-detail__form">
          <input type="hidden" name="travellerId" value={guest.travellerId} />
          <label className="staff-field staff-field--full">
            <span>Desk notes</span>
            <textarea
              name="deskNotes"
              rows={3}
              defaultValue={guest.deskNotes ?? ""}
              className="staff-input"
              placeholder="Preferences, incidents, how to greet them…"
            />
          </label>
          <label className="staff-field staff-field--full">
            <span>Tags (comma-separated)</span>
            <input
              name="tags"
              defaultValue={(guest.tags ?? []).join(", ")}
              className="staff-input"
              placeholder="returning, early riser"
            />
          </label>
          <label className="staff-guest-detail__check">
            <input
              type="checkbox"
              name="blacklisted"
              defaultChecked={guest.blacklisted}
            />
            <span>Watchlist / do not rebook without owner</span>
          </label>
          <label className="staff-field staff-field--full">
            <span>Watchlist reason</span>
            <input
              name="blacklistReason"
              defaultValue={guest.blacklistReason ?? ""}
              className="staff-input"
            />
          </label>
          <button
            type="submit"
            disabled={profilePending}
            className="staff-ops__primary"
          >
            {profilePending ? "Saving…" : "Save guest file"}
          </button>
          {profileState.error ? (
            <p className="type-caption text-error">{profileState.error}</p>
          ) : null}
          {profileState.success ? (
            <p className="type-caption text-success">{profileState.success}</p>
          ) : null}
        </form>
      </section>
    </aside>
  );
}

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

  const pending = guests.filter((g) => g.status === "upcoming");
  const checkedIn = guests.filter((g) => g.status === "checked-in");
  const vacantCount = beds.length - guests.length;
  const dueCount = guests.filter((g) => g.balanceDue > 0).length;

  const [open, setOpen] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(rooms.map((r) => [r.id, true])),
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => subscribeGuestPhotos(() => setTick((n) => n + 1)), []);

  const selected = guests.find((g) => g.stayId === selectedId) ?? null;

  return (
    <div className="staff-guests-layout" data-tour="staff-guests-roster">
      <div className="staff-room-list">
        {pending.length > 0 ? (
          <section className="staff-pending mb-6">
            <h2 className="staff-title">Pending arrivals</h2>
            <p className="staff-lead">
              These belong on Arrivals — check in there to unlock House, Out, and
              People. Shown here only if still linked to a bed.
            </p>
            <ul className="staff-pending__list mt-4">
              {pending.map((guest) => {
                const photo = resolveGuestPhoto(
                  guest.travellerId,
                  guest.seedAvatarUrl,
                );
                return (
                  <li key={guest.stayId} className="staff-pending__row">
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
                      <p className="staff-bed-row__bed">
                        {guest.roomName} · {guest.bedLabel}
                        {guest.demoPin
                          ? ` · PIN ${guest.demoPin}`
                          : " · PIN on check-in"}
                      </p>
                      <p className="type-caption">
                        Due {formatStayDate(guest.checkIn)}
                      </p>
                      <FolioBadge guest={guest} />
                    </div>
                    <CheckInButton stayId={guest.stayId} />
                    <RevokeStayButton stayId={guest.stayId} />
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        <div className="staff-room-list__meta">
          <p>
            <strong>{checkedIn.length}</strong> in house ·{" "}
            <strong>{beds.length}</strong> beds ·{" "}
            <strong>{vacantCount}</strong> vacant ·{" "}
            <strong>{dueCount}</strong> with balance ·{" "}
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
                    const isPending = guest.status === "upcoming";
                    const isSelected = selectedId === guest.stayId;
                    return (
                      <li
                        key={guest.stayId}
                        className={`staff-bed-row${isPending ? " staff-bed-row--pending" : ""}${isSelected ? " staff-bed-row--selected" : ""}${guest.blacklisted ? " staff-bed-row--watch" : ""}`}
                      >
                        <button
                          type="button"
                          className="staff-bed-row__open"
                          onClick={() =>
                            setSelectedId(
                              isSelected ? null : guest.stayId,
                            )
                          }
                        >
                          <div className="staff-bed-row__avatar">
                            {photo ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={photo} alt="" />
                            ) : (
                              <span>{guest.firstName.slice(0, 1)}</span>
                            )}
                          </div>
                          <div className="staff-bed-row__main">
                            <p className="staff-bed-row__name">
                              {guest.firstName}
                              {guest.pastStays.length > 0
                                ? ` · ${guest.pastStays.length} past`
                                : ""}
                            </p>
                            <p className="staff-bed-row__bed">{guest.bedLabel}</p>
                            <FolioBadge guest={guest} />
                          </div>
                          <div className="staff-bed-row__dates">
                            <p>In {formatStayDate(guest.checkIn)}</p>
                            <p>Out {formatStayDate(guest.checkOut)}</p>
                          </div>
                        </button>
                        {guest.blacklisted ? (
                          <span className="staff-bed-row__badge staff-bed-row__badge--watch">
                            Watchlist
                          </span>
                        ) : isPending ? (
                          <span className="staff-bed-row__badge staff-bed-row__badge--pending">
                            Pending
                          </span>
                        ) : !photo ? (
                          <span className="staff-bed-row__badge">No photo</span>
                        ) : null}
                        {isPending ? (
                          <>
                            <CheckInButton stayId={guest.stayId} />
                            <RevokeStayButton stayId={guest.stayId} />
                          </>
                        ) : (
                          <>
                            <CheckoutStayButton stayId={guest.stayId} />
                            <RevokeStayButton stayId={guest.stayId} />
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </section>
          );
        })}
      </div>

      {selected ? (
        <GuestDetailPanel
          guest={selected}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </div>
  );
}
