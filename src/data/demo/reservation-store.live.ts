/**
 * Live-db reservation implementation (USE_LIVE_DB / no DATABASE_URL fallback).
 * Stay create / check-in go through the dual-run stays facade so PINs land in
 * Postgres when DATABASE_URL is set.
 */
import { getState, updateState } from "@/data/persist/live-db";
import { buildMockBookingFixtures } from "@/data/demo/reservation-fixtures";
import {
  checkInStay,
  createStay,
  getStay,
  listStaysForHostel,
} from "@/data/stays";
import { beds as allBeds, rooms as allRooms } from "@/data/demo/seed";
import { folioTotalCharge } from "@/lib/reservation-folio";
import type {
  Reservation,
  ReservationSource,
} from "@/lib/types";

export function listReservationsLive(hostelId: string): Reservation[] {
  return getState()
    .reservations.filter((r) => r.hostelId === hostelId)
    .sort(
      (a, b) =>
        new Date(a.arrivalAt).getTime() - new Date(b.arrivalAt).getTime(),
    );
}

export function getReservationLive(id: string): Reservation | null {
  return getState().reservations.find((r) => r.id === id) ?? null;
}

export function createReservationLive(input: {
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
}): Reservation {
  return updateState((state) => {
    const now = new Date().toISOString();
    const reservation: Reservation = {
      id: `res_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      hostelId: input.hostelId,
      guestName: input.guestName.trim(),
      guestCount: input.guestCount ?? 1,
      arrivalAt: input.arrivalAt,
      departureAt: input.departureAt,
      roomTypeLabel: input.roomTypeLabel.trim() || "Any bed",
      source: input.source,
      externalId: input.externalId ?? null,
      status: "expected",
      notes: input.notes?.trim() || undefined,
      createdAt: now,
      updatedAt: now,
      isSimulation: input.isSimulation,
      tripToken: input.tripToken,
      guestEmail: input.guestEmail?.trim() || undefined,
      expectedBalance: input.expectedBalance,
      amountPaid: input.amountPaid,
    };
    state.reservations = [reservation, ...state.reservations];
    return reservation;
  });
}

export function findReservationByTripTokenLive(
  token: string,
): Reservation | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  return (
    getState().reservations.find((r) => r.tripToken === trimmed) ?? null
  );
}

export function importMockBookingArrivalsLive(hostelId: string): {
  added: number;
  skipped: number;
} {
  return updateState((state) => {
    const existingExt = new Set(
      state.reservations
        .filter((r) => r.hostelId === hostelId && r.externalId)
        .map((r) => r.externalId as string),
    );
    let added = 0;
    let skipped = 0;
    for (const fixture of buildMockBookingFixtures(hostelId)) {
      if (fixture.externalId && existingExt.has(fixture.externalId)) {
        skipped += 1;
        continue;
      }
      state.reservations = [fixture, ...state.reservations];
      if (fixture.externalId) existingExt.add(fixture.externalId);
      added += 1;
    }
    return { added, skipped };
  });
}

export function importCsvArrivalsLive(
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
): { added: number; skipped: number } {
  return updateState((state) => {
    const existingExt = new Set(
      state.reservations
        .filter((r) => r.hostelId === hostelId && r.externalId)
        .map((r) => r.externalId as string),
    );
    let added = 0;
    let skipped = 0;
    const now = new Date().toISOString();
    const batch: Reservation[] = [];

    for (const row of rows) {
      if (row.externalId && existingExt.has(row.externalId)) {
        skipped += 1;
        continue;
      }
      const reservation: Reservation = {
        id: `res_csv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}_${added}`,
        hostelId,
        guestName: row.guestName.trim(),
        guestCount: row.guestCount,
        arrivalAt: row.arrivalAt,
        departureAt: row.departureAt,
        roomTypeLabel: row.roomTypeLabel.trim() || "Any bed",
        source: "manual",
        externalId: row.externalId,
        status: "expected",
        notes: row.notes?.trim() || undefined,
        createdAt: now,
        updatedAt: now,
        guestEmail: row.guestEmail?.trim() || undefined,
        expectedBalance: row.expectedBalance,
        amountPaid: row.amountPaid,
        isSimulation: false,
      };
      batch.push(reservation);
      if (row.externalId) existingExt.add(row.externalId);
      added += 1;
    }

    if (batch.length > 0) {
      state.reservations = [...batch, ...state.reservations];
    }
    return { added, skipped };
  });
}

export function cancelReservationLive(
  reservationId: string,
): Reservation | null {
  return updateState((state) => {
    const idx = state.reservations.findIndex((r) => r.id === reservationId);
    if (idx < 0) return null;
    const next: Reservation = {
      ...state.reservations[idx],
      status: "cancelled",
      updatedAt: new Date().toISOString(),
    };
    state.reservations = [
      ...state.reservations.slice(0, idx),
      next,
      ...state.reservations.slice(idx + 1),
    ];
    return next;
  });
}

/**
 * Cancel every open sales-demo booking in one write — avoids N disk commits
 * when restarting the walkthrough.
 */
export function cancelSalesDemoReservationsLive(
  hostelId: string,
  externalPrefix: string,
): { cleared: number; stayIds: string[] } {
  return updateState((state) => {
    const now = new Date().toISOString();
    const stayIds: string[] = [];
    let cleared = 0;
    state.reservations = state.reservations.map((r) => {
      if (
        r.hostelId !== hostelId ||
        r.status === "cancelled" ||
        !r.externalId?.startsWith(externalPrefix)
      ) {
        return r;
      }
      cleared += 1;
      if (r.stayId) stayIds.push(r.stayId);
      return { ...r, status: "cancelled" as const, updatedAt: now };
    });
    for (const stayId of stayIds) {
      const stay = state.stays[stayId];
      if (stay && stay.status !== "checked-out") {
        state.stays[stayId] = {
          ...stay,
          status: "checked-out",
          accessExpiresAt: now,
        };
      }
    }
    return { cleared, stayIds };
  });
}

export async function assignReservationBedLive(
  reservationId: string,
  bedId: string,
): Promise<{ reservation: Reservation; pin: string } | null> {
  const reservation = getReservationLive(reservationId);
  if (!reservation || reservation.status === "cancelled") return null;
  if (reservation.status === "checked_in") return null;
  if (reservation.status === "assigned" && reservation.stayId) return null;

  const bed = allBeds.find((b) => b.id === bedId);
  const room = bed
    ? allRooms.find(
        (r) => r.id === bed.roomId && r.hostelId === reservation.hostelId,
      )
    : null;
  if (!bed || !room) return null;

  const now = new Date();
  const hostelStays = await listStaysForHostel(reservation.hostelId);
  const occupied = hostelStays.some(
    (s) =>
      s.bedId === bedId &&
      s.status !== "checked-out" &&
      new Date(s.accessExpiresAt) > now,
  );
  if (occupied) return null;

  const { stay } = await createStay({
    hostelId: reservation.hostelId,
    firstName: reservation.guestName,
    roomId: room.id,
    bedId: bed.id,
    checkIn: reservation.arrivalAt,
    checkOut: reservation.departureAt,
    status: "upcoming",
    deferPin: true,
    totalCharge: folioTotalCharge({
      expectedBalance: reservation.expectedBalance,
      amountPaid: reservation.amountPaid,
    }),
    paidAmount: reservation.amountPaid,
  });

  const updated = updateState((state) => {
    const idx = state.reservations.findIndex((r) => r.id === reservationId);
    if (idx < 0) return null;
    const next: Reservation = {
      ...state.reservations[idx],
      status: "assigned",
      roomId: room.id,
      bedId: bed.id,
      stayId: stay.id,
      updatedAt: new Date().toISOString(),
    };
    state.reservations = [
      ...state.reservations.slice(0, idx),
      next,
      ...state.reservations.slice(idx + 1),
    ];
    return next;
  });

  if (!updated) return null;
  // PIN deferred until check-in — empty string keeps callers honest.
  return { reservation: updated, pin: "" };
}

export async function checkInReservationLive(
  reservationId: string,
): Promise<{ reservation: Reservation; pin: string } | null> {
  const reservation = getReservationLive(reservationId);
  if (!reservation?.stayId || reservation.status === "cancelled") return null;

  const stay = await checkInStay(reservation.stayId);
  if (!stay) return null;

  const updated = updateState((state) => {
    const idx = state.reservations.findIndex((r) => r.id === reservationId);
    if (idx < 0) return null;
    const next: Reservation = {
      ...state.reservations[idx],
      status: "checked_in",
      updatedAt: new Date().toISOString(),
    };
    state.reservations = [
      ...state.reservations.slice(0, idx),
      next,
      ...state.reservations.slice(idx + 1),
    ];
    return next;
  });

  if (!updated) return null;
  return { reservation: updated, pin: stay.demoPin };
}

export function markReservationCheckedInByStayLive(stayId: string): void {
  updateState((state) => {
    const idx = state.reservations.findIndex((r) => r.stayId === stayId);
    if (idx < 0) return;
    if (state.reservations[idx].status === "cancelled") return;
    state.reservations = [
      ...state.reservations.slice(0, idx),
      {
        ...state.reservations[idx],
        status: "checked_in",
        updatedAt: new Date().toISOString(),
      },
      ...state.reservations.slice(idx + 1),
    ];
  });
}

export async function listFreeBedsLive(hostelId: string): Promise<{
  bedId: string;
  label: string;
  roomId: string;
  roomName: string;
  roomType: import("@/lib/types").Room["type"];
}[]> {
  const now = new Date();
  const hostelRooms = allRooms.filter((r) => r.hostelId === hostelId);
  const roomById = new Map(hostelRooms.map((r) => [r.id, r]));
  const hostelStays = await listStaysForHostel(hostelId);
  const occupied = new Set(
    hostelStays
      .filter(
        (s) =>
          s.status !== "checked-out" &&
          new Date(s.accessExpiresAt) > now,
      )
      .map((s) => s.bedId),
  );
  return allBeds
    .filter((b) => roomById.has(b.roomId) && !occupied.has(b.id))
    .map((b) => {
      const room = roomById.get(b.roomId)!;
      return {
        bedId: b.id,
        label: `${room.name} · ${b.label}`,
        roomId: room.id,
        roomName: room.name,
        roomType: room.type,
      };
    });
}

export function getInventoryLive(hostelId: string): {
  rooms: { id: string; name: string }[];
  beds: { id: string; roomId: string; label: string }[];
} {
  const rooms = allRooms
    .filter((r) => r.hostelId === hostelId)
    .map((r) => ({ id: r.id, name: r.name }));
  const roomIds = new Set(rooms.map((r) => r.id));
  const beds = allBeds
    .filter((b) => roomIds.has(b.roomId))
    .map((b) => ({ id: b.id, roomId: b.roomId, label: b.label }));
  return { rooms, beds };
}
