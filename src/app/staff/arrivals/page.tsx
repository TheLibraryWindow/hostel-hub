import type { Metadata } from "next";
import Link from "next/link";
import {
  StaffArrivalsBoard,
  StaffCsvImportForm,
  StaffImportMockArrivalsButton,
  StaffManualReservationForm,
  type ArrivalsNeedsBedRow,
  type ArrivalsReadyRow,
} from "@/components/staff/StaffArrivalsBoard";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  getHostelInventory,
  listFreeBedsForHostel,
  listReservationsForHostel,
  reservationSourceLabel,
} from "@/data/demo/reservation-store";
import { getStaffHostel } from "@/data/demo/staff-store";
import {
  findTravellersByName,
  getPendingStays,
  getStay,
  getTraveller,
  listPastStaysForTraveller,
} from "@/data/stays";
import { formatStayDate, isSameLocalDay } from "@/lib/guest";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { usePostgresArrivals } from "@/lib/flags";
import { getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability, staffHomePath } from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Arrivals",
};

export default async function StaffArrivalsPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  if (!hasStaffCapability(session.role, "checkIn")) {
    redirect(staffHomePath(session.role));
  }
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));
  const now = new Date();
  const pgArrivals = usePostgresArrivals();

  const inventory = await getHostelInventory(hostel.id);
  const roomById = new Map(inventory.rooms.map((r) => [r.id, r]));
  const bedById = new Map(inventory.beds.map((b) => [b.id, b]));
  const freeBeds = await listFreeBedsForHostel(hostel.id);

  const reservations = await listReservationsForHostel(hostel.id);
  const needsBed: ArrivalsNeedsBedRow[] = [];
  for (const r of reservations.filter((row) => row.status === "expected")) {
    const matches = await findTravellersByName(hostel.id, r.guestName);
    const watch = matches.find((t) => t.blacklisted);
    const known = matches[0];
    const pastCount = known
      ? (await listPastStaysForTraveller(hostel.id, known.id)).length
      : 0;
    needsBed.push({
      id: r.id,
      guestName: r.guestName,
      guestCount: r.guestCount,
      roomTypeLabel: r.roomTypeLabel,
      sourceLabel: reservationSourceLabel(r.source),
      externalId: r.externalId,
      arrivalLabel: formatStayDate(r.arrivalAt),
      departureLabel: formatStayDate(r.departureAt),
      notes: r.notes,
      isSimulation: r.isSimulation,
      watchlistReason: watch?.blacklistReason ?? (watch ? "Watchlist" : undefined),
      pastStayCount: pastCount || undefined,
      deskNotes: known?.deskNotes,
      expectedBalance: r.expectedBalance,
      amountPaid: r.amountPaid,
    });
  }

  const assignedOpen = reservations.filter((r) => r.status === "assigned");
  const linkedStayIds = new Set(
    assignedOpen.map((r) => r.stayId).filter((id): id is string => Boolean(id)),
  );

  const readyFromRes: ArrivalsReadyRow[] = [];
  for (const r of assignedOpen) {
    if (!r.stayId || !r.roomId || !r.bedId) continue;
    const stay = await getStay(r.stayId);
    if (!stay || stay.status !== "upcoming") continue;
    const room = roomById.get(r.roomId);
    const bed = bedById.get(r.bedId);
    if (!room || !bed) continue;
    readyFromRes.push({
      id: r.id,
      guestName: r.guestName,
      sourceLabel: reservationSourceLabel(r.source),
      roomName: room.name,
      bedLabel: bed.label,
      pin: stay.demoPin || "",
      arrivalLabel: formatStayDate(r.arrivalAt),
      isSimulation: r.isSimulation,
      reservationId: r.id,
      stayId: stay.id,
    });
  }

  const orphanUpcoming = (await getPendingStays(hostel.id)).filter(
    (s) => !linkedStayIds.has(s.id),
  );
  const readyOrphans: ArrivalsReadyRow[] = [];
  for (const stay of orphanUpcoming) {
    const traveller = await getTraveller(stay.travellerId);
    const room = roomById.get(stay.roomId);
    const bed = bedById.get(stay.bedId);
    if (!traveller || !room || !bed) continue;
    readyOrphans.push({
      id: stay.id,
      guestName: traveller.firstName,
      sourceLabel: "Issued stay",
      roomName: room.name,
      bedLabel: bed.label,
      pin: stay.demoPin || "",
      arrivalLabel: formatStayDate(stay.checkIn),
      stayId: stay.id,
    });
  }

  const ready = [...readyFromRes, ...readyOrphans];
  const arrivingNow: ArrivalsReadyRow[] = [];
  for (const row of ready) {
    const stay = await getStay(row.stayId);
    if (!stay) continue;
    if (isSameLocalDay(stay.checkIn, now) || new Date(stay.checkIn) <= now) {
      arrivingNow.push(row);
    }
  }
  const arrivingIds = new Set(arrivingNow.map((r) => r.stayId));
  /** Ready lane: PIN issued but not also in Arriving now (avoid duplicate cards). */
  const readyWaiting = ready.filter((row) => !arrivingIds.has(row.stayId));

  return (
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Staff desk · Arrivals</p>
          <h1 className="staff-page-title">Today’s arrivals</h1>
          <p className="staff-lead">
            Bring tonight’s list in from Cloudbeds as a spreadsheet, or add a
            booking by hand. Give them a bed, check them in, hand over the phone
            code. When they leave, check out on Guests so the bed is free again.
            {pgArrivals
              ? " Bookings, beds, and stay PINs use Postgres when DATABASE_URL is set."
              : ""}
          </p>
          <nav className="staff-ops__btn-row mt-4" aria-label="Arrivals shortcuts">
            <Link href="/staff/guests" className="staff-ops__ghost">
              In-house roster
            </Link>
            <Link href="/staff/invite" className="staff-ops__ghost">
              Walk-in
            </Link>
          </nav>
        </header>

        <div className="staff-panel mt-4">
          <StaffCsvImportForm />
        </div>

        <div className="staff-arrivals__toolbar staff-panel mt-4">
          <StaffImportMockArrivalsButton />
        </div>

        <div className="mt-6">
          <StaffArrivalsBoard
            needsBed={needsBed}
            ready={readyWaiting}
            arrivingNow={arrivingNow}
            beds={freeBeds}
          />
        </div>

        <section className="staff-panel mt-8" aria-labelledby="manual-booking">
          <h2 id="manual-booking" className="staff-title">
            Add manual booking
          </h2>
          <p className="staff-lead">
            Phone or direct reservation — lands in Needs bed until you assign.
          </p>
          <div className="mt-4">
            <StaffManualReservationForm />
          </div>
        </section>
      </main>
    </StaffPageShell>
  );
}
