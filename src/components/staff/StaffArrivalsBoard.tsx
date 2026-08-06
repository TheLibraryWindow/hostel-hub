"use client";

import { useActionState, useMemo } from "react";
import { StaffCheckInButton } from "@/components/staff/StaffDeskActions";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  bedsForRoomRequest,
  type FreeBedOption,
} from "@/lib/arrivals-beds";
import {
  importStaffCsvArrivals,
  importStaffMockBookingArrivals,
  assignStaffReservationBed,
  cancelStaffReservation,
  checkInStaffReservation,
  createStaffReservation,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

export type { FreeBedOption };

export type ArrivalsNeedsBedRow = {
  id: string;
  guestName: string;
  guestCount: number;
  roomTypeLabel: string;
  sourceLabel: string;
  externalId: string | null;
  arrivalLabel: string;
  departureLabel: string;
  notes?: string;
  isSimulation?: boolean;
  /** Soft match against desk CRM — watchlist / returning guest. */
  watchlistReason?: string;
  pastStayCount?: number;
  deskNotes?: string;
  expectedBalance?: number;
  amountPaid?: number;
};

export type ArrivalsReadyRow = {
  id: string;
  guestName: string;
  sourceLabel: string;
  roomName: string;
  bedLabel: string;
  pin: string;
  arrivalLabel: string;
  isSimulation?: boolean;
  reservationId?: string;
  stayId: string;
};

function todayInputValue(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function FormFlash({ state }: { state: StaffFormState }) {
  if (state.error) {
    return (
      <p className="type-body-sm text-error mt-2" role="alert">
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <div className="mt-2" role="status">
        <p className="type-caption text-success">{state.success}</p>
        {state.pin ? (
          <p className="staff-arrivals__pin-handoff mt-2">
            Stay PIN <code className="staff-desk__pin staff-desk__pin--xl">{state.pin}</code>
          </p>
        ) : null}
      </div>
    );
  }
  return null;
}

function AssignBedForm({
  reservationId,
  beds,
  roomTypeLabel,
}: {
  reservationId: string;
  beds: FreeBedOption[];
  roomTypeLabel: string;
}) {
  const [state, action, pending] = useActionState(
    assignStaffReservationBed,
    initial,
  );
  const options = bedsForRoomRequest(beds, roomTypeLabel);

  if (options.length === 0) {
    return <p className="staff-hint">No free beds — free one on Guests.</p>;
  }

  return (
    <form action={action} className="staff-arrivals__assign">
      <input type="hidden" name="reservationId" value={reservationId} />
      <select
        name="bedId"
        required
        className="staff-input staff-arrivals__bed-select"
        defaultValue={options[0].bedId}
        aria-label="Assign bed"
      >
        {options.map((b) => (
          <option key={b.bedId} value={b.bedId}>
            {b.label}
          </option>
        ))}
      </select>
      <button type="submit" disabled={pending} className="staff-ops__primary">
        {pending ? "Assigning…" : "Assign bed"}
      </button>
      <FormFlash state={state} />
    </form>
  );
}

function CancelReservationButton({ reservationId }: { reservationId: string }) {
  const [state, action, pending] = useActionState(
    cancelStaffReservation,
    initial,
  );
  return (
    <form action={action}>
      <input type="hidden" name="reservationId" value={reservationId} />
      <button type="submit" disabled={pending} className="staff-ops__ghost">
        {pending ? "Cancelling…" : "Cancel"}
      </button>
      <FormFlash state={state} />
    </form>
  );
}

function CheckInReservationButton({
  reservationId,
}: {
  reservationId: string;
}) {
  const [state, action, pending] = useActionState(
    checkInStaffReservation,
    initial,
  );
  return (
    <form action={action}>
      <input type="hidden" name="reservationId" value={reservationId} />
      <button type="submit" disabled={pending} className="staff-ops__primary">
        {pending ? "Checking in…" : "Check in"}
      </button>
      <FormFlash state={state} />
    </form>
  );
}

export function StaffImportMockArrivalsButton() {
  const [state, action, pending] = useActionState(
    importStaffMockBookingArrivals,
    initial,
  );
  return (
    <form action={action} className="staff-arrivals__import">
      <button type="submit" disabled={pending} className="staff-ops__ghost">
        {pending ? "Importing…" : "Import sample Booking.com arrivals"}
      </button>
      <StatusChip tone="info">Simulation</StatusChip>
      <FormFlash state={state} />
    </form>
  );
}

export function StaffCsvImportForm() {
  const [state, action, pending] = useActionState(
    importStaffCsvArrivals,
    initial,
  );
  return (
    <form
      action={action}
      className="staff-arrivals__csv"
      encType="multipart/form-data"
      data-tour="arrivals-csv-import"
    >
      <div className="staff-arrivals__csv-copy">
        <h2 className="staff-title">Bring bookings in from a spreadsheet</h2>
        <p className="staff-lead">
          Export today’s arrivals from Cloudbeds (or another booking system) as
          a CSV file, then upload it here. Matching booking numbers are skipped
          so you can import again safely. Money still owed shows up when you
          give them a bed.
        </p>
        <p className="type-caption">
          Need at least: guest name, arrival date, departure date. Optional:
          room type, booking number, email, number of guests, balance due,
          already paid, notes.{" "}
          <a
            href="/samples/cloudbeds-arrivals-sample.csv"
            className="underline"
            download
          >
            Download a sample file
          </a>
        </p>
      </div>
      <div className="staff-arrivals__csv-actions">
        <input
          type="file"
          name="csvFile"
          accept=".csv,text/csv"
          required
          className="staff-input"
          aria-label="CSV file"
        />
        <button type="submit" disabled={pending} className="staff-ops__primary">
          {pending ? "Importing…" : "Import bookings"}
        </button>
      </div>
      <FormFlash state={state} />
    </form>
  );
}

export function StaffManualReservationForm() {
  const [state, action, pending] = useActionState(
    createStaffReservation,
    initial,
  );
  const defaults = useMemo(
    () => ({
      arrival: todayInputValue(0),
      departure: todayInputValue(2),
    }),
    [],
  );

  return (
    <form action={action} className="space-y-4">
      <div className="staff-form-grid">
        <label className="staff-field">
          <span>Guest first name</span>
          <input
            name="guestName"
            required
            minLength={2}
            placeholder="e.g. Alex"
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Guests</span>
          <input
            name="guestCount"
            type="number"
            min={1}
            max={12}
            defaultValue={1}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Room type</span>
          <input
            name="roomTypeLabel"
            placeholder="e.g. 6-bed mixed dorm"
            className="staff-input"
            defaultValue="Any bed"
          />
        </label>
        <label className="staff-field">
          <span>Arrival</span>
          <input
            type="date"
            name="arrivalDate"
            required
            defaultValue={defaults.arrival}
            className="staff-input"
          />
        </label>
        <label className="staff-field">
          <span>Departure</span>
          <input
            type="date"
            name="departureDate"
            required
            defaultValue={defaults.departure}
            className="staff-input"
          />
        </label>
        <label className="staff-field staff-field--wide">
          <span>Notes (optional)</span>
          <input
            name="notes"
            className="staff-input"
            placeholder="Late arrival…"
          />
        </label>
      </div>
      <button type="submit" disabled={pending} className="staff-ops__primary">
        {pending ? "Adding…" : "Add manual booking"}
      </button>
      <FormFlash state={state} />
    </form>
  );
}

export function StaffArrivalsBoard({
  needsBed,
  ready,
  arrivingNow,
  beds,
}: {
  needsBed: ArrivalsNeedsBedRow[];
  ready: ArrivalsReadyRow[];
  arrivingNow: ArrivalsReadyRow[];
  beds: FreeBedOption[];
}) {
  return (
    <div className="staff-arrivals__lanes">
      <section
        className="staff-panel"
        aria-labelledby="lane-needs-bed"
        data-tour="arrivals-needs-bed"
      >
        <div className="staff-panel__head">
          <h2 id="lane-needs-bed" className="staff-title">
            Needs bed
          </h2>
          <StatusChip tone={needsBed.length > 0 ? "warning" : "success"}>
            {needsBed.length}
          </StatusChip>
        </div>
        {needsBed.length === 0 ? (
          <p className="staff-hint">No unassigned bookings.</p>
        ) : (
          <ul className="staff-desk__list">
            {needsBed.map((row) => (
              <li key={row.id} className="staff-arrivals__card">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="type-body-sm font-semibold text-text-primary">
                      {row.guestName}
                      {row.guestCount > 1 ? ` · ×${row.guestCount}` : ""}
                    </p>
                    {row.isSimulation ? (
                      <StatusChip tone="info">Simulation</StatusChip>
                    ) : null}
                  </div>
                  <p className="type-caption">
                    {row.roomTypeLabel} · {row.sourceLabel}
                    {row.externalId ? ` · ${row.externalId}` : ""}
                  </p>
                  <p className="type-caption">
                    {row.arrivalLabel} → {row.departureLabel}
                  </p>
                  {row.notes ? (
                    <p className="mt-1 type-caption text-text-secondary">
                      {row.notes}
                    </p>
                  ) : null}
                  {row.watchlistReason ? (
                    <p className="staff-arrivals__watch" role="alert">
                      Watchlist — {row.watchlistReason}
                    </p>
                  ) : null}
                  {row.pastStayCount && row.pastStayCount > 0 ? (
                    <p className="type-caption mt-1">
                      Returning · {row.pastStayCount} past stay
                      {row.pastStayCount === 1 ? "" : "s"}
                      {row.deskNotes ? ` · ${row.deskNotes}` : ""}
                    </p>
                  ) : row.deskNotes ? (
                    <p className="type-caption mt-1">{row.deskNotes}</p>
                  ) : null}
                  {row.expectedBalance !== undefined &&
                  row.expectedBalance > 0 ? (
                    <p className="staff-arrivals__balance">
                      Balance due €{row.expectedBalance.toFixed(2)}
                      {row.amountPaid
                        ? ` · €${row.amountPaid.toFixed(2)} already paid`
                        : ""}
                    </p>
                  ) : null}
                </div>
                <AssignBedForm
                  reservationId={row.id}
                  beds={beds}
                  roomTypeLabel={row.roomTypeLabel}
                />
                <CancelReservationButton reservationId={row.id} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="staff-panel" aria-labelledby="lane-ready">
        <div className="staff-panel__head">
          <h2 id="lane-ready" className="staff-title">
            Ready · bed assigned
          </h2>
          <StatusChip tone={ready.length > 0 ? "accent" : "neutral"}>
            {ready.length}
          </StatusChip>
        </div>
        {ready.length === 0 ? (
          <p className="staff-hint">No beds waiting for check-in yet.</p>
        ) : (
          <ul className="staff-desk__list">
            {ready.map((row) => (
              <li key={row.id} className="staff-arrivals__card">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="type-body-sm font-semibold">{row.guestName}</p>
                    {row.isSimulation ? (
                      <StatusChip tone="info">Simulation</StatusChip>
                    ) : null}
                  </div>
                  <p className="type-caption">
                    {row.roomName} · {row.bedLabel} · arrives {row.arrivalLabel}
                  </p>
                  <p className="mt-1 type-caption text-text-secondary">
                    {row.pin
                      ? <>Stay PIN <code className="staff-desk__pin">{row.pin}</code></>
                      : "PIN issues when you check them in"}
                  </p>
                  <p className="type-caption">{row.sourceLabel}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section
        className="staff-panel"
        aria-labelledby="lane-checkin"
        data-tour="arrivals-checkin"
      >
        <div className="staff-panel__head">
          <h2 id="lane-checkin" className="staff-title">
            Arriving now · check in
          </h2>
          <StatusChip tone={arrivingNow.length > 0 ? "warning" : "success"}>
            {arrivingNow.length}
          </StatusChip>
        </div>
        {arrivingNow.length === 0 ? (
          <p className="staff-hint">Nobody waiting at the desk.</p>
        ) : (
          <ul className="staff-desk__list">
            {arrivingNow.map((row) => (
              <li
                key={row.id}
                className="staff-arrivals__card staff-arrivals__card--row"
              >
                <div className="min-w-0">
                  <p className="type-body-sm font-semibold">{row.guestName}</p>
                  <p className="type-caption">
                    {row.roomName} · {row.bedLabel}
                    {row.pin ? (
                      <>
                        {" "}
                        · PIN <code className="staff-desk__pin">{row.pin}</code>
                      </>
                    ) : (
                      " · PIN on check-in"
                    )}
                  </p>
                </div>
                {row.reservationId ? (
                  <CheckInReservationButton reservationId={row.reservationId} />
                ) : (
                  <StaffCheckInButton stayId={row.stayId} />
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
