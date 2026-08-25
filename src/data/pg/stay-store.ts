/**
 * Postgres stay + traveller store (Phase 2).
 * Domain status uses "checked-in"; Prisma StayStatus uses checked_in.
 */
import {
  StayStatus as PgStayStatus,
  type Stay as PgStay,
  type Traveller as PgTraveller,
  type Prisma,
} from "@prisma/client";
import {
  derivePaymentStatus,
  normalizeGuestName,
} from "@/data/demo/stay-store";
import { prisma } from "@/lib/db";
import type {
  Stay,
  StayPaymentStatus,
  Traveller,
} from "@/lib/types";

function toDomainStatus(status: PgStayStatus): Stay["status"] {
  if (status === PgStayStatus.checked_in) return "checked-in";
  if (status === PgStayStatus.checked_out) return "checked-out";
  return "upcoming";
}

function toPgStatus(status: Stay["status"]): PgStayStatus {
  if (status === "checked-in") return PgStayStatus.checked_in;
  if (status === "checked-out") return PgStayStatus.checked_out;
  return PgStayStatus.upcoming;
}

function jsonStringArray(value: Prisma.JsonValue | null | undefined): string[] | undefined {
  if (value == null) return undefined;
  if (!Array.isArray(value)) return undefined;
  return value.filter((v): v is string => typeof v === "string");
}

function toDomainTraveller(row: PgTraveller): Traveller {
  return {
    id: row.id,
    firstName: row.firstName,
    languages: row.languages,
    homeCity: row.homeCity ?? undefined,
    avatarUrl: row.avatarUrl ?? undefined,
    bio: row.bio ?? undefined,
    interests: jsonStringArray(row.interests),
    deskNotes: row.deskNotes ?? undefined,
    tags: jsonStringArray(row.tags),
    blacklisted: row.blacklisted || undefined,
    blacklistReason: row.blacklistReason ?? undefined,
  };
}

function toDomainStay(row: PgStay): Stay {
  return {
    id: row.id,
    hostelId: row.hostelId,
    travellerId: row.travellerId,
    roomId: row.roomId ?? "",
    bedId: row.bedId ?? "",
    checkIn: row.checkIn.toISOString(),
    checkOut: row.checkOut.toISOString(),
    status: toDomainStatus(row.status),
    hideRoomFromGuest: row.hideRoomFromGuest || undefined,
    demoPin: row.demoPin,
    accessExpiresAt: row.accessExpiresAt.toISOString(),
    totalCharge: row.totalCharge ?? undefined,
    paidAmount: row.paidAmount ?? undefined,
    paymentStatus: (row.paymentStatus as StayPaymentStatus | null) ?? undefined,
    folioNote: row.folioNote ?? undefined,
  };
}

function randomSixDigitPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function generateUniqueStayPinPg(hostelId: string): Promise<string> {
  const existing = await prisma.stay.findMany({
    where: { hostelId },
    select: { demoPin: true },
  });
  const taken = new Set(existing.map((s) => s.demoPin));
  let pin = randomSixDigitPin();
  while (taken.has(pin)) {
    pin = randomSixDigitPin();
  }
  return pin;
}

export async function getStayPg(stayId: string): Promise<Stay | null> {
  const row = await prisma.stay.findUnique({ where: { id: stayId } });
  return row ? toDomainStay(row) : null;
}

export async function getTravellerPg(
  travellerId: string,
): Promise<Traveller | null> {
  const row = await prisma.traveller.findUnique({ where: { id: travellerId } });
  return row ? toDomainTraveller(row) : null;
}

export async function listStaysForHostelPg(hostelId: string): Promise<Stay[]> {
  const rows = await prisma.stay.findMany({ where: { hostelId } });
  return rows.map(toDomainStay);
}

export async function findStayByAccessPg(
  hostelId: string,
  pin: string,
): Promise<Stay | null> {
  const trimmed = pin.trim();
  if (!/^\d{6}$/.test(trimmed)) return null;
  const now = new Date();
  const row = await prisma.stay.findFirst({
    where: {
      hostelId,
      demoPin: trimmed,
      status: { not: PgStayStatus.checked_out },
      OR: [
        { accessExpiresAt: { gt: now } },
        { status: PgStayStatus.checked_in },
      ],
    },
  });
  return row ? toDomainStay(row) : null;
}

export async function getActiveStaysPg(
  hostelId: string,
  now = new Date(),
): Promise<Stay[]> {
  const rows = await prisma.stay.findMany({
    where: {
      hostelId,
      status: PgStayStatus.checked_in,
      checkIn: { lte: now },
      checkOut: { gte: now },
    },
  });
  return rows.map(toDomainStay);
}

export async function getPendingStaysPg(
  hostelId: string,
  now = new Date(),
): Promise<Stay[]> {
  const rows = await prisma.stay.findMany({
    where: {
      hostelId,
      status: PgStayStatus.upcoming,
      checkOut: { gte: now },
      accessExpiresAt: { gt: now },
    },
  });
  return rows.map(toDomainStay);
}

export async function listOccupyingStaysPg(
  hostelId: string,
  now = new Date(),
): Promise<Stay[]> {
  const rows = await prisma.stay.findMany({
    where: {
      hostelId,
      status: { in: [PgStayStatus.checked_in, PgStayStatus.upcoming] },
      accessExpiresAt: { gt: now },
    },
  });
  return rows.map(toDomainStay);
}

export async function listPastStaysForTravellerPg(
  hostelId: string,
  travellerId: string,
  excludeStayId?: string,
): Promise<Stay[]> {
  const rows = await prisma.stay.findMany({
    where: {
      hostelId,
      travellerId,
      status: PgStayStatus.checked_out,
      ...(excludeStayId ? { id: { not: excludeStayId } } : {}),
    },
    orderBy: { checkOut: "desc" },
  });
  return rows.map(toDomainStay);
}

export async function findTravellersByNamePg(
  hostelId: string,
  guestName: string,
): Promise<Traveller[]> {
  const needle = normalizeGuestName(guestName);
  if (!needle) return [];
  const stays = await prisma.stay.findMany({
    where: { hostelId },
    select: { travellerId: true },
    distinct: ["travellerId"],
  });
  if (stays.length === 0) return [];
  const travellers = await prisma.traveller.findMany({
    where: { id: { in: stays.map((s) => s.travellerId) } },
  });
  return travellers
    .map(toDomainTraveller)
    .filter((t) => normalizeGuestName(t.firstName) === needle);
}

async function findReusableTravellerPg(
  hostelId: string,
  firstName: string,
): Promise<Traveller | null> {
  const matches = await findTravellersByNamePg(hostelId, firstName);
  return matches[0] ?? null;
}

export async function checkInStayPg(
  stayId: string,
  now = new Date(),
): Promise<Stay | null> {
  const current = await prisma.stay.findUnique({ where: { id: stayId } });
  if (!current || current.status === PgStayStatus.checked_out) return null;

  const needsPin = !/^\d{6}$/.test(current.demoPin);
  const demoPin = needsPin
    ? await generateUniqueStayPinPg(current.hostelId)
    : current.demoPin;

  const row = await prisma.stay.update({
    where: { id: stayId },
    data: {
      demoPin,
      status: PgStayStatus.checked_in,
      checkIn: now,
    },
  });
  return toDomainStay(row);
}

export async function resetStayToUpcomingPg(
  stayId: string,
  checkInIso: string,
): Promise<Stay | null> {
  const current = await prisma.stay.findUnique({ where: { id: stayId } });
  if (!current) return null;
  const row = await prisma.stay.update({
    where: { id: stayId },
    data: {
      status: PgStayStatus.upcoming,
      checkIn: new Date(checkInIso),
    },
  });
  return toDomainStay(row);
}

export async function createStayPg(input: {
  hostelId: string;
  firstName: string;
  roomId: string;
  bedId: string;
  checkIn: string;
  checkOut: string;
  status?: Stay["status"];
  deferPin?: boolean;
  totalCharge?: number;
  paidAmount?: number;
}): Promise<{ stay: Stay; traveller: Traveller }> {
  const existing = await findReusableTravellerPg(
    input.hostelId,
    input.firstName,
  );

  let travellerRow: PgTraveller;
  if (existing) {
    travellerRow = (await prisma.traveller.findUnique({
      where: { id: existing.id },
    }))!;
  } else {
    const stamp = Date.now().toString(36);
    const rand = Math.random().toString(36).slice(2, 6);
    travellerRow = await prisma.traveller.create({
      data: {
        id: `trv_${stamp}_${rand}`,
        firstName: input.firstName.trim(),
        languages: [],
      },
    });
  }

  const accessExpiresAt = new Date(
    new Date(input.checkOut).getTime() + 24 * 60 * 60 * 1000,
  );
  const nights = Math.max(
    1,
    Math.ceil(
      (new Date(input.checkOut).getTime() -
        new Date(input.checkIn).getTime()) /
        (24 * 60 * 60 * 1000),
    ),
  );
  const totalCharge = input.totalCharge ?? nights * 24;
  const paidAmount = input.paidAmount ?? 0;
  const stamp = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 6);
  const demoPin = input.deferPin
    ? ""
    : await generateUniqueStayPinPg(input.hostelId);

  const stayRow = await prisma.stay.create({
    data: {
      id: `stay_${stamp}_${rand}`,
      hostelId: input.hostelId,
      travellerId: travellerRow.id,
      roomId: input.roomId,
      bedId: input.bedId,
      checkIn: new Date(input.checkIn),
      checkOut: new Date(input.checkOut),
      status: toPgStatus(input.status ?? "upcoming"),
      demoPin,
      accessExpiresAt,
      totalCharge,
      paidAmount,
      paymentStatus: derivePaymentStatus(totalCharge, paidAmount),
    },
  });

  return {
    stay: toDomainStay(stayRow),
    traveller: toDomainTraveller(travellerRow),
  };
}

export async function checkoutStayPg(stayId: string): Promise<Stay | null> {
  const current = await prisma.stay.findUnique({ where: { id: stayId } });
  if (!current || current.status !== PgStayStatus.checked_in) return null;
  const row = await prisma.stay.update({
    where: { id: stayId },
    data: { status: PgStayStatus.checked_out },
  });
  return toDomainStay(row);
}

export async function ensureStayAccessWindowPg(
  stayId: string,
  now = new Date(),
): Promise<Stay | null> {
  const current = await prisma.stay.findUnique({ where: { id: stayId } });
  if (!current) return null;
  if (current.status !== PgStayStatus.checked_in) return toDomainStay(current);
  if (current.accessExpiresAt > now && current.checkOut >= now) {
    return toDomainStay(current);
  }
  const checkOut = new Date(now);
  checkOut.setDate(checkOut.getDate() + 2);
  checkOut.setHours(11, 0, 0, 0);
  const accessExpiresAt = new Date(checkOut);
  accessExpiresAt.setDate(accessExpiresAt.getDate() + 1);
  const row = await prisma.stay.update({
    where: { id: stayId },
    data: { checkOut, accessExpiresAt },
  });
  return toDomainStay(row);
}

export async function revokeStayPg(stayId: string): Promise<Stay | null> {
  const current = await prisma.stay.findUnique({ where: { id: stayId } });
  if (!current) return null;
  const row = await prisma.stay.update({
    where: { id: stayId },
    data: {
      status: PgStayStatus.checked_out,
      accessExpiresAt: new Date(),
    },
  });
  return toDomainStay(row);
}

export async function updateStayFolioPg(
  stayId: string,
  patch: {
    totalCharge?: number;
    paidAmount?: number;
    paymentStatus?: StayPaymentStatus;
    folioNote?: string;
    markPaid?: boolean;
  },
): Promise<Stay | null> {
  const current = await prisma.stay.findUnique({ where: { id: stayId } });
  if (!current) return null;

  let totalCharge = patch.totalCharge ?? current.totalCharge ?? 0;
  let paidAmount = patch.paidAmount ?? current.paidAmount ?? 0;
  let paymentStatus =
    (patch.paymentStatus ??
      (current.paymentStatus as StayPaymentStatus | null) ??
      "unpaid") as StayPaymentStatus;

  if (patch.markPaid) {
    paidAmount = totalCharge;
    paymentStatus = "paid";
  } else if (patch.paymentStatus === "comped") {
    paymentStatus = "comped";
  } else {
    paymentStatus = derivePaymentStatus(totalCharge, paidAmount, paymentStatus);
  }

  const folioNote =
    patch.folioNote !== undefined
      ? patch.folioNote.trim() || null
      : current.folioNote;

  const row = await prisma.stay.update({
    where: { id: stayId },
    data: {
      totalCharge,
      paidAmount,
      paymentStatus,
      folioNote,
    },
  });
  return toDomainStay(row);
}

export async function updateTravellerDeskProfilePg(
  travellerId: string,
  patch: {
    deskNotes?: string;
    tags?: string[];
    blacklisted?: boolean;
    blacklistReason?: string;
  },
): Promise<Traveller | null> {
  const current = await prisma.traveller.findUnique({
    where: { id: travellerId },
  });
  if (!current) return null;

  const blacklisted =
    patch.blacklisted !== undefined ? patch.blacklisted : current.blacklisted;
  let blacklistReason: string | null =
    patch.blacklistReason !== undefined
      ? patch.blacklistReason.trim() || null
      : current.blacklistReason;
  if (blacklisted === false) blacklistReason = null;

  const row = await prisma.traveller.update({
    where: { id: travellerId },
    data: {
      deskNotes:
        patch.deskNotes !== undefined
          ? patch.deskNotes.trim() || null
          : current.deskNotes,
      tags:
        patch.tags !== undefined
          ? patch.tags.map((t) => t.trim()).filter(Boolean)
          : undefined,
      blacklisted,
      blacklistReason,
    },
  });
  return toDomainTraveller(row);
}

/** Upsert seed traveller + stay rows (Garden demo). */
export async function upsertTravellerPg(traveller: Traveller): Promise<void> {
  await prisma.traveller.upsert({
    where: { id: traveller.id },
    create: {
      id: traveller.id,
      firstName: traveller.firstName,
      languages: traveller.languages,
      homeCity: traveller.homeCity ?? null,
      avatarUrl: traveller.avatarUrl ?? null,
      bio: traveller.bio ?? null,
      interests: traveller.interests ?? undefined,
      deskNotes: traveller.deskNotes ?? null,
      tags: traveller.tags ?? undefined,
      blacklisted: Boolean(traveller.blacklisted),
      blacklistReason: traveller.blacklistReason ?? null,
    },
    update: {
      firstName: traveller.firstName,
      languages: traveller.languages,
      homeCity: traveller.homeCity ?? null,
      avatarUrl: traveller.avatarUrl ?? null,
      bio: traveller.bio ?? null,
      interests: traveller.interests ?? undefined,
      deskNotes: traveller.deskNotes ?? null,
      tags: traveller.tags ?? undefined,
      blacklisted: Boolean(traveller.blacklisted),
      blacklistReason: traveller.blacklistReason ?? null,
    },
  });
}

export async function upsertStayPg(stay: Stay): Promise<void> {
  await prisma.stay.upsert({
    where: { id: stay.id },
    create: {
      id: stay.id,
      hostelId: stay.hostelId,
      travellerId: stay.travellerId,
      roomId: stay.roomId || null,
      bedId: stay.bedId || null,
      checkIn: new Date(stay.checkIn),
      checkOut: new Date(stay.checkOut),
      status: toPgStatus(stay.status),
      hideRoomFromGuest: Boolean(stay.hideRoomFromGuest),
      demoPin: stay.demoPin,
      accessExpiresAt: new Date(stay.accessExpiresAt),
      totalCharge: stay.totalCharge ?? null,
      paidAmount: stay.paidAmount ?? null,
      paymentStatus: stay.paymentStatus ?? null,
      folioNote: stay.folioNote ?? null,
    },
    update: {
      hostelId: stay.hostelId,
      travellerId: stay.travellerId,
      roomId: stay.roomId || null,
      bedId: stay.bedId || null,
      checkIn: new Date(stay.checkIn),
      checkOut: new Date(stay.checkOut),
      status: toPgStatus(stay.status),
      hideRoomFromGuest: Boolean(stay.hideRoomFromGuest),
      demoPin: stay.demoPin,
      accessExpiresAt: new Date(stay.accessExpiresAt),
      totalCharge: stay.totalCharge ?? null,
      paidAmount: stay.paidAmount ?? null,
      paymentStatus: stay.paymentStatus ?? null,
      folioNote: stay.folioNote ?? null,
    },
  });
}

/** Delete all stays for a hostel, then travellers with no remaining stays. */
export async function clearHostelStaysPg(hostelId: string): Promise<void> {
  const stays = await prisma.stay.findMany({
    where: { hostelId },
    select: { id: true, travellerId: true },
  });
  const travellerIds = [...new Set(stays.map((s) => s.travellerId))];
  await prisma.stay.deleteMany({ where: { hostelId } });
  for (const travellerId of travellerIds) {
    const remaining = await prisma.stay.count({ where: { travellerId } });
    if (remaining === 0) {
      await prisma.traveller.delete({ where: { id: travellerId } }).catch(() => {
        /* already gone */
      });
    }
  }
}
