/**
 * Dual-run reservation facade:
 * - DATABASE_URL set → Postgres Arrivals + inventory
 * - otherwise → live-db (JSON) path
 *
 * Guest stays / PINs always create via live-db createStay when assigning.
 */
import {
  assignReservationBedLive,
  cancelReservationLive,
  cancelSalesDemoReservationsLive,
  checkInReservationLive,
  createReservationLive,
  findReservationByTripTokenLive,
  getInventoryLive,
  getReservationLive,
  importCsvArrivalsLive,
  importMockBookingArrivalsLive,
  listFreeBedsLive,
  listReservationsLive,
  markReservationCheckedInByStayLive,
} from "@/data/demo/reservation-store.live";
import {
  assignReservationBedPg,
  cancelReservationPg,
  cancelSalesDemoReservationsPg,
  checkInReservationPg,
  createReservationPg,
  findReservationByTripTokenPg,
  getReservationPg,
  importMockBookingArrivalsPg,
  listFreeBedsPg,
  listReservationsPg,
  markReservationCheckedInByStayPg,
} from "@/data/pg/reservation-store";
import { getInventoryPg } from "@/data/pg/inventory";
import { listLiveStaysForHostel } from "@/data/demo/stay-store";
import { getLiveStay } from "@/data/demo/stay-store";
import { usePostgresArrivals } from "@/lib/flags";
import { SALES_DEMO_EXTERNAL_PREFIX } from "@/lib/sales-demo";
import type {
  Reservation,
  ReservationSource,
  ReservationStatus,
} from "@/lib/types";

export { buildMockBookingFixtures } from "@/data/demo/reservation-fixtures";

function usePgArrivals(): boolean {
  return usePostgresArrivals();
}

function occupiedBedIdsForHostel(hostelId: string): Set<string> {
  const now = new Date();
  return new Set(
    listLiveStaysForHostel(hostelId)
      .filter(
        (s) =>
          s.status !== "checked-out" && new Date(s.accessExpiresAt) > now,
      )
      .map((s) => s.bedId),
  );
}

export async function listReservationsForHostel(
  hostelId: string,
): Promise<Reservation[]> {
  if (usePgArrivals()) return listReservationsPg(hostelId);
  return listReservationsLive(hostelId);
}

export async function getReservation(
  id: string,
): Promise<Reservation | null> {
  if (usePgArrivals()) return getReservationPg(id);
  return getReservationLive(id);
}

export async function countArrivalsNeedingBed(
  hostelId: string,
): Promise<number> {
  const list = await listReservationsForHostel(hostelId);
  return list.filter((r) => r.status === "expected").length;
}

export async function countArrivalsReadyToCheckIn(
  hostelId: string,
): Promise<number> {
  const list = await listReservationsForHostel(hostelId);
  return list.filter((r) => {
    if (r.status !== "assigned" || !r.stayId) return false;
    const stay = getLiveStay(r.stayId);
    return stay?.status === "upcoming";
  }).length;
}

export async function createReservation(input: {
  hostelId: string;
  guestName: string;
  guestCount?: number;
  arrivalAt: string;
  departureAt: string;
  roomTypeLabel: string;
  source: ReservationSource;
  externalId?: string | null;
  notes?: string;
  isSimulation?: boolean;
  tripToken?: string;
  guestEmail?: string;
  expectedBalance?: number;
  amountPaid?: number;
}): Promise<Reservation> {
  if (usePgArrivals()) {
    const notesBits = [input.notes?.trim()].filter(Boolean) as string[];
    if (input.expectedBalance !== undefined) {
      notesBits.push(`Balance due €${input.expectedBalance}`);
    }
    if (input.amountPaid !== undefined) {
      notesBits.push(`Paid €${input.amountPaid}`);
    }
    return createReservationPg({
      ...input,
      notes: notesBits.length ? notesBits.join(" · ") : undefined,
    });
  }
  return createReservationLive(input);
}

export async function importCsvArrivals(
  hostelId: string,
  rows: {
    guestName: string;
    guestCount: number;
    arrivalAt: string;
    departureAt: string;
    roomTypeLabel: string;
    externalId: string | null;
    guestEmail?: string;
    notes?: string;
    expectedBalance?: number;
    amountPaid?: number;
  }[],
): Promise<{ added: number; skipped: number }> {
  if (usePgArrivals()) {
    let added = 0;
    let skipped = 0;
    const existing = await listReservationsPg(hostelId);
    const ext = new Set(
      existing.map((r) => r.externalId).filter((id): id is string => Boolean(id)),
    );
    for (const row of rows) {
      if (row.externalId && ext.has(row.externalId)) {
        skipped += 1;
        continue;
      }
      await createReservation({
        hostelId,
        guestName: row.guestName,
        guestCount: row.guestCount,
        arrivalAt: row.arrivalAt,
        departureAt: row.departureAt,
        roomTypeLabel: row.roomTypeLabel,
        source: "manual",
        externalId: row.externalId,
        guestEmail: row.guestEmail,
        notes: row.notes,
        expectedBalance: row.expectedBalance,
        amountPaid: row.amountPaid,
      });
      if (row.externalId) ext.add(row.externalId);
      added += 1;
    }
    return { added, skipped };
  }
  return importCsvArrivalsLive(hostelId, rows);
}

export async function findReservationByTripToken(
  token: string,
): Promise<Reservation | null> {
  if (usePgArrivals()) return findReservationByTripTokenPg(token);
  return findReservationByTripTokenLive(token);
}

export async function importMockBookingArrivals(hostelId: string): Promise<{
  added: number;
  skipped: number;
}> {
  if (usePgArrivals()) return importMockBookingArrivalsPg(hostelId);
  return importMockBookingArrivalsLive(hostelId);
}

export async function cancelReservation(
  reservationId: string,
): Promise<Reservation | null> {
  if (usePgArrivals()) return cancelReservationPg(reservationId);
  return cancelReservationLive(reservationId);
}

/** Batch-cancel sales walkthrough bookings (one DB round-trip). */
export async function cancelSalesDemoReservations(
  hostelId: string,
): Promise<{ cleared: number; stayIds: string[] }> {
  if (usePgArrivals()) {
    return cancelSalesDemoReservationsPg(hostelId, SALES_DEMO_EXTERNAL_PREFIX);
  }
  return cancelSalesDemoReservationsLive(hostelId, SALES_DEMO_EXTERNAL_PREFIX);
}

export async function assignReservationBed(
  reservationId: string,
  bedId: string,
): Promise<{ reservation: Reservation; pin: string } | null> {
  if (usePgArrivals()) {
    const reservation = await getReservationPg(reservationId);
    if (!reservation) return null;
    return assignReservationBedPg(
      reservationId,
      bedId,
      occupiedBedIdsForHostel(reservation.hostelId),
    );
  }
  return assignReservationBedLive(reservationId, bedId);
}

export async function checkInReservation(
  reservationId: string,
): Promise<{ reservation: Reservation; pin: string } | null> {
  if (usePgArrivals()) return checkInReservationPg(reservationId);
  return checkInReservationLive(reservationId);
}

export async function markReservationCheckedInByStay(
  stayId: string,
): Promise<void> {
  if (usePgArrivals()) {
    await markReservationCheckedInByStayPg(stayId);
    return;
  }
  markReservationCheckedInByStayLive(stayId);
}

export async function listFreeBedsForHostel(hostelId: string): Promise<
  {
    bedId: string;
    label: string;
    roomId: string;
    roomName: string;
    roomType: import("@/lib/types").Room["type"];
  }[]
> {
  if (usePgArrivals()) {
    return listFreeBedsPg(hostelId, occupiedBedIdsForHostel(hostelId));
  }
  return listFreeBedsLive(hostelId);
}

export async function getHostelInventory(hostelId: string): Promise<{
  rooms: { id: string; name: string }[];
  beds: { id: string; roomId: string; label: string }[];
}> {
  if (usePgArrivals()) return getInventoryPg(hostelId);
  return getInventoryLive(hostelId);
}

export function reservationSourceLabel(source: ReservationSource): string {
  switch (source) {
    case "mock_booking":
      return "Booking.com (simulation)";
    case "mock_airbnb":
      return "Airbnb (simulation)";
    case "manual":
      return "Manual / CSV";
    case "walk_in":
      return "Walk-in";
  }
}

export function reservationStatusLabel(status: ReservationStatus): string {
  switch (status) {
    case "expected":
      return "Needs bed";
    case "assigned":
      return "Bed assigned";
    case "checked_in":
      return "Checked in";
    case "cancelled":
      return "Cancelled";
  }
}
