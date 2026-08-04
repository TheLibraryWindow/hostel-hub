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
  checkInReservationLive,
  createReservationLive,
  findReservationByTripTokenLive,
  getInventoryLive,
  getReservationLive,
  importMockBookingArrivalsLive,
  listFreeBedsLive,
  listReservationsLive,
  markReservationCheckedInByStayLive,
} from "@/data/demo/reservation-store.live";
import {
  assignReservationBedPg,
  cancelReservationPg,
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
import { isPostgresTenancyEnabled } from "@/lib/flags";
import type {
  Reservation,
  ReservationSource,
  ReservationStatus,
} from "@/lib/types";

export { buildMockBookingFixtures } from "@/data/demo/reservation-fixtures";

function usePgArrivals(): boolean {
  return isPostgresTenancyEnabled();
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
}): Promise<Reservation> {
  if (usePgArrivals()) return createReservationPg(input);
  return createReservationLive(input);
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
      return "Manual";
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
