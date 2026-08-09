import {
  ReservationSource as PgSource,
  ReservationStatus as PgStatus,
  type Reservation as PgReservation,
} from "@prisma/client";
import { buildMockBookingFixtures } from "@/data/demo/reservation-fixtures";
import { checkInStay, createStay } from "@/data/stays";
import { listFreeBedsPg } from "@/data/pg/inventory";
import { prisma } from "@/lib/db";
import {
  folioTotalCharge,
  parseFolioFromNotes,
} from "@/lib/reservation-folio";
import type {
  Reservation,
  ReservationSource,
  ReservationStatus,
} from "@/lib/types";

function toDomain(row: PgReservation): Reservation {
  const folio = parseFolioFromNotes(row.notes);
  return {
    id: row.id,
    hostelId: row.hostelId,
    guestName: row.guestName,
    guestCount: row.guestCount,
    arrivalAt: row.arrivalAt.toISOString(),
    departureAt: row.departureAt.toISOString(),
    roomTypeLabel: row.roomTypeLabel,
    source: row.source as ReservationSource,
    externalId: row.externalId,
    status: row.status as ReservationStatus,
    roomId: row.roomId ?? undefined,
    bedId: row.bedId ?? undefined,
    stayId: row.stayId ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    isSimulation: row.isSimulation || undefined,
    tripToken: row.tripToken ?? undefined,
    guestEmail: row.guestEmail ?? undefined,
    expectedBalance: folio.expectedBalance,
    amountPaid: folio.amountPaid,
  };
}

export async function listReservationsPg(
  hostelId: string,
): Promise<Reservation[]> {
  const rows = await prisma.reservation.findMany({
    where: { hostelId },
    orderBy: { arrivalAt: "asc" },
  });
  return rows.map(toDomain);
}

export async function getReservationPg(
  id: string,
): Promise<Reservation | null> {
  const row = await prisma.reservation.findUnique({ where: { id } });
  return row ? toDomain(row) : null;
}

export async function createReservationPg(input: {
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
  const row = await prisma.reservation.create({
    data: {
      hostelId: input.hostelId,
      guestName: input.guestName.trim(),
      guestCount: input.guestCount ?? 1,
      arrivalAt: new Date(input.arrivalAt),
      departureAt: new Date(input.departureAt),
      roomTypeLabel: input.roomTypeLabel.trim() || "Any bed",
      source: input.source as PgSource,
      externalId: input.externalId ?? null,
      status: PgStatus.expected,
      notes: input.notes?.trim() || null,
      isSimulation: Boolean(input.isSimulation),
      tripToken: input.tripToken ?? null,
      guestEmail: input.guestEmail?.trim() || null,
    },
  });
  return toDomain(row);
}

export async function importMockBookingArrivalsPg(hostelId: string): Promise<{
  added: number;
  skipped: number;
}> {
  const existing = await prisma.reservation.findMany({
    where: { hostelId, externalId: { not: null } },
    select: { externalId: true },
  });
  const existingExt = new Set(
    existing.map((r) => r.externalId).filter((id): id is string => Boolean(id)),
  );
  let added = 0;
  let skipped = 0;
  for (const fixture of buildMockBookingFixtures(hostelId)) {
    if (fixture.externalId && existingExt.has(fixture.externalId)) {
      skipped += 1;
      continue;
    }
    await prisma.reservation.create({
      data: {
        id: fixture.id,
        hostelId: fixture.hostelId,
        guestName: fixture.guestName,
        guestCount: fixture.guestCount,
        arrivalAt: new Date(fixture.arrivalAt),
        departureAt: new Date(fixture.departureAt),
        roomTypeLabel: fixture.roomTypeLabel,
        source: fixture.source as PgSource,
        externalId: fixture.externalId,
        status: PgStatus.expected,
        notes: fixture.notes ?? null,
        isSimulation: Boolean(fixture.isSimulation),
      },
    });
    if (fixture.externalId) existingExt.add(fixture.externalId);
    added += 1;
  }
  return { added, skipped };
}

export async function cancelReservationPg(
  reservationId: string,
): Promise<Reservation | null> {
  const current = await prisma.reservation.findUnique({
    where: { id: reservationId },
  });
  if (!current) return null;
  const row = await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: PgStatus.cancelled },
  });
  return toDomain(row);
}

/** One round-trip cancel for sales walkthrough resets (avoids N× Neon latency). */
export async function cancelSalesDemoReservationsPg(
  hostelId: string,
  externalPrefix: string,
): Promise<{ cleared: number; stayIds: string[] }> {
  const open = await prisma.reservation.findMany({
    where: {
      hostelId,
      status: { not: PgStatus.cancelled },
      externalId: { startsWith: externalPrefix },
    },
    select: { id: true, stayId: true },
  });
  if (open.length === 0) return { cleared: 0, stayIds: [] };
  await prisma.reservation.updateMany({
    where: { id: { in: open.map((r) => r.id) } },
    data: { status: PgStatus.cancelled },
  });
  return {
    cleared: open.length,
    stayIds: open
      .map((r) => r.stayId)
      .filter((id): id is string => Boolean(id)),
  };
}

export async function assignReservationBedPg(
  reservationId: string,
  bedId: string,
  occupiedBedIds: Set<string>,
): Promise<{ reservation: Reservation; pin: string } | null> {
  const reservation = await getReservationPg(reservationId);
  if (!reservation || reservation.status === "cancelled") return null;
  if (reservation.status === "checked_in") return null;
  if (reservation.status === "assigned" && reservation.stayId) return null;
  if (occupiedBedIds.has(bedId)) return null;

  const bed = await prisma.bed.findUnique({
    where: { id: bedId },
    include: { room: true },
  });
  if (!bed || bed.room.hostelId !== reservation.hostelId) return null;

  const { stay } = await createStay({
    hostelId: reservation.hostelId,
    firstName: reservation.guestName,
    roomId: bed.roomId,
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

  const row = await prisma.reservation.update({
    where: { id: reservationId },
    data: {
      status: PgStatus.assigned,
      roomId: bed.roomId,
      bedId: bed.id,
      stayId: stay.id,
    },
  });

  return { reservation: toDomain(row), pin: "" };
}

export async function checkInReservationPg(
  reservationId: string,
): Promise<{ reservation: Reservation; pin: string } | null> {
  const reservation = await getReservationPg(reservationId);
  if (!reservation?.stayId || reservation.status === "cancelled") return null;

  const stay = await checkInStay(reservation.stayId);
  if (!stay) return null;

  const row = await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: PgStatus.checked_in },
  });
  return { reservation: toDomain(row), pin: stay.demoPin };
}

export async function findReservationByTripTokenPg(
  token: string,
): Promise<Reservation | null> {
  const trimmed = token.trim();
  if (!trimmed) return null;
  const row = await prisma.reservation.findUnique({
    where: { tripToken: trimmed },
  });
  return row ? toDomain(row) : null;
}

export async function markReservationCheckedInByStayPg(
  stayId: string,
): Promise<void> {
  const current = await prisma.reservation.findFirst({
    where: { stayId },
  });
  if (!current || current.status === PgStatus.cancelled) return;
  await prisma.reservation.update({
    where: { id: current.id },
    data: { status: PgStatus.checked_in },
  });
}

export { listFreeBedsPg };
