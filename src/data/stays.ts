/**
 * Dual-run stay / traveller facade:
 * - DATABASE_URL set → Postgres (usePostgresStays)
 * - otherwise → live-db JSON (sync wrapped in Promise.resolve)
 *
 * Pure helpers (isStayUnlocked, stayBalanceDue, …) stay on demo/stay-store.
 */
import {
  beds as allBeds,
  hostels as seedHostels,
  rooms as allRooms,
} from "@/data/demo/seed";
import {
  checkInStay as checkInStayLive,
  checkoutStay as checkoutStayLive,
  createStay as createStayLive,
  ensureStayAccessWindowLive,
  findLiveStayByAccess,
  findTravellersByName as findTravellersByNameLive,
  generateUniqueStayPin as generateUniqueStayPinLive,
  getActiveStaysLive,
  getLiveStay,
  getPendingStaysLive,
  listLiveStaysForHostel,
  listOccupyingStaysLive,
  listPastStaysForTraveller as listPastStaysForTravellerLive,
  resetStayToUpcoming as resetStayToUpcomingLive,
  revokeStay as revokeStayLive,
  updateStayFolio as updateStayFolioLive,
  updateTravellerDeskProfile as updateTravellerDeskProfileLive,
} from "@/data/demo/stay-store";
import { DEMO_HOSTEL_CODE, DEMO_PENDING_PIN, DEMO_STAY_PIN } from "@/data/demo/credentials";
import { gardenStays, gardenTravellers } from "@/data/demo/garden-occupancy";
import { getStaffHostel } from "@/data/demo/staff-store";
import {
  checkInStayPg,
  checkoutStayPg,
  createStayPg,
  ensureStayAccessWindowPg,
  findStayByAccessPg,
  findTravellersByNamePg,
  generateUniqueStayPinPg,
  getActiveStaysPg,
  getPendingStaysPg,
  getStayPg,
  getTravellerPg,
  listOccupyingStaysPg,
  listPastStaysForTravellerPg,
  listStaysForHostelPg,
  resetStayToUpcomingPg,
  revokeStayPg,
  updateStayFolioPg,
  updateTravellerDeskProfilePg,
  upsertStayPg,
  upsertTravellerPg,
} from "@/data/pg/stay-store";
import { getState, updateState } from "@/data/persist/live-db";
import { prisma } from "@/lib/db";
import { usePostgresStays } from "@/lib/flags";
import type {
  Hostel,
  Stay,
  StayPaymentStatus,
  Traveller,
} from "@/lib/types";

export {
  derivePaymentStatus,
  hasIssuedStayPin,
  isStayUnlocked,
  normalizeGuestName,
  stayBalanceDue,
} from "@/data/demo/stay-store";

function usePg(): boolean {
  return usePostgresStays();
}

function hostelFromSeedOrLive(hostelId: string): Hostel | null {
  return (
    getStaffHostel(hostelId) ??
    seedHostels.find((h) => h.id === hostelId) ??
    null
  );
}

async function findHostelByCode(hostelCode: string): Promise<Hostel | null> {
  const code = hostelCode.trim().toLowerCase();
  if (!code) return null;

  const fromLive = Object.values(getState().hostels).find(
    (h) => h.code.toLowerCase() === code,
  );
  if (fromLive) return fromLive;

  const fromSeed = seedHostels.find((h) => h.code.toLowerCase() === code);
  if (fromSeed) return fromSeed;

  if (usePg()) {
    const row = await prisma.hostel.findFirst({
      where: { code: { equals: hostelCode.trim(), mode: "insensitive" } },
    });
    if (row) return hostelFromSeedOrLive(row.id);
  }
  return null;
}

export async function getStay(stayId: string): Promise<Stay | null> {
  if (usePg()) return getStayPg(stayId);
  return getLiveStay(stayId);
}

export async function getTraveller(
  travellerId: string,
): Promise<Traveller | null> {
  if (usePg()) return getTravellerPg(travellerId);
  return getState().travellers[travellerId] ?? null;
}

export async function getTravellersByIds(
  ids: Iterable<string>,
): Promise<Record<string, Traveller>> {
  const unique = [...new Set([...ids].filter(Boolean))];
  const found = await Promise.all(unique.map((id) => getTraveller(id)));
  const out: Record<string, Traveller> = {};
  unique.forEach((id, i) => {
    const person = found[i];
    if (person) out[id] = person;
  });
  return out;
}

export async function listStaysForHostel(hostelId: string): Promise<Stay[]> {
  if (usePg()) return listStaysForHostelPg(hostelId);
  return listLiveStaysForHostel(hostelId);
}

export async function findStayByAccess(
  hostelId: string,
  pin: string,
): Promise<Stay | null> {
  if (usePg()) return findStayByAccessPg(hostelId, pin);
  return findLiveStayByAccess(hostelId, pin);
}

function isGardenDemoPin(hostelCode: string, pin: string): boolean {
  return (
    hostelCode.trim().toLowerCase() === DEMO_HOSTEL_CODE.toLowerCase() &&
    (pin === DEMO_STAY_PIN || pin === DEMO_PENDING_PIN)
  );
}

/** Keep the sales-demo PIN window live even when seed dates have drifted. */
function withFreshDemoAccess(stay: Stay): Stay {
  const now = new Date();
  const checkOut = new Date(now);
  checkOut.setDate(checkOut.getDate() + 3);
  checkOut.setHours(11, 0, 0, 0);
  const accessExpiresAt = new Date(checkOut);
  accessExpiresAt.setDate(accessExpiresAt.getDate() + 1);

  if (stay.status === "upcoming") {
    return {
      ...stay,
      checkOut: checkOut.toISOString(),
      accessExpiresAt: accessExpiresAt.toISOString(),
    };
  }

  const checkIn = new Date(now);
  checkIn.setDate(checkIn.getDate() - 1);
  checkIn.setHours(14, 0, 0, 0);
  return {
    ...stay,
    status: "checked-in",
    checkIn: checkIn.toISOString(),
    checkOut: checkOut.toISOString(),
    accessExpiresAt: accessExpiresAt.toISOString(),
  };
}

export async function findStayByHostelCodeAndPin(
  hostelCode: string,
  pin: string,
): Promise<Stay | null> {
  if (isGardenDemoPin(hostelCode, pin)) {
    const restored = await restoreGardenDemoStayByPin(pin);
    if (restored) return restored;
  }

  const hostel = await findHostelByCode(hostelCode);
  if (!hostel) return null;
  return findStayByAccess(hostel.id, pin);
}

export async function ensureStayAccessWindow(
  stayId: string,
  now = new Date(),
): Promise<Stay | null> {
  if (usePg()) return ensureStayAccessWindowPg(stayId, now);
  return ensureStayAccessWindowLive(stayId, now);
}

/** Re-seed Maya / River when the demo PIN was revoked or dates drifted. */
export async function restoreGardenDemoStayByPin(
  pin: string,
): Promise<Stay | null> {
  const stay = gardenStays.find((s) => s.demoPin === pin);
  if (!stay || stay.status === "checked-out") return null;
  const traveller = gardenTravellers.find((t) => t.id === stay.travellerId);
  if (!traveller) return null;

  const refreshed = withFreshDemoAccess(stay);

  if (usePg()) {
    try {
      await upsertTravellerPg(traveller);
      await upsertStayPg(refreshed);
      const fromPg = await getStayPg(refreshed.id);
      if (fromPg) return fromPg;
    } catch {
      // Dual-run: hosted Postgres can lag seed/FKs — keep the pitch path on live-db.
    }
  }

  return updateState((state) => {
    state.travellers[traveller.id] = { ...traveller };
    state.stays[refreshed.id] = { ...refreshed };
    return refreshed;
  });
}

export async function getActiveStays(
  hostelId: string,
  now = new Date(),
): Promise<Stay[]> {
  if (usePg()) return getActiveStaysPg(hostelId, now);
  return getActiveStaysLive(hostelId, now);
}

export async function getPendingStays(
  hostelId: string,
  now = new Date(),
): Promise<Stay[]> {
  if (usePg()) return getPendingStaysPg(hostelId, now);
  return getPendingStaysLive(hostelId, now);
}

export async function listOccupyingStays(
  hostelId: string,
  now = new Date(),
): Promise<Stay[]> {
  if (usePg()) return listOccupyingStaysPg(hostelId, now);
  return listOccupyingStaysLive(hostelId, now);
}

export async function listPastStaysForTraveller(
  hostelId: string,
  travellerId: string,
  excludeStayId?: string,
): Promise<Stay[]> {
  if (usePg()) {
    return listPastStaysForTravellerPg(hostelId, travellerId, excludeStayId);
  }
  return listPastStaysForTravellerLive(hostelId, travellerId, excludeStayId);
}

export async function findTravellersByName(
  hostelId: string,
  guestName: string,
): Promise<Traveller[]> {
  if (usePg()) return findTravellersByNamePg(hostelId, guestName);
  return findTravellersByNameLive(hostelId, guestName);
}

export async function generateUniqueStayPin(hostelId: string): Promise<string> {
  if (usePg()) return generateUniqueStayPinPg(hostelId);
  return generateUniqueStayPinLive(hostelId);
}

export async function checkInStay(
  stayId: string,
  now = new Date(),
): Promise<Stay | null> {
  if (usePg()) return checkInStayPg(stayId, now);
  return checkInStayLive(stayId, now);
}

export async function resetStayToUpcoming(
  stayId: string,
  checkInIso: string,
): Promise<Stay | null> {
  if (usePg()) return resetStayToUpcomingPg(stayId, checkInIso);
  return resetStayToUpcomingLive(stayId, checkInIso);
}

export async function createStay(input: {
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
  if (usePg()) return createStayPg(input);
  return createStayLive(input);
}

export async function checkoutStay(stayId: string): Promise<Stay | null> {
  if (usePg()) return checkoutStayPg(stayId);
  return checkoutStayLive(stayId);
}

export async function revokeStay(stayId: string): Promise<Stay | null> {
  if (usePg()) return revokeStayPg(stayId);
  return revokeStayLive(stayId);
}

export async function updateStayFolio(
  stayId: string,
  patch: {
    totalCharge?: number;
    paidAmount?: number;
    paymentStatus?: StayPaymentStatus;
    folioNote?: string;
    markPaid?: boolean;
  },
): Promise<Stay | null> {
  if (usePg()) return updateStayFolioPg(stayId, patch);
  return updateStayFolioLive(stayId, patch);
}

export async function updateTravellerDeskProfile(
  travellerId: string,
  patch: {
    deskNotes?: string;
    tags?: string[];
    blacklisted?: boolean;
    blacklistReason?: string;
  },
): Promise<Traveller | null> {
  if (usePg()) return updateTravellerDeskProfilePg(travellerId, patch);
  return updateTravellerDeskProfileLive(travellerId, patch);
}

export async function getStayBundle(stayId: string) {
  const stay = await getStay(stayId);
  if (!stay) return null;

  const hostel = hostelFromSeedOrLive(stay.hostelId);
  const traveller = await getTraveller(stay.travellerId);
  const room = allRooms.find((r) => r.id === stay.roomId);
  const bed = allBeds.find((b) => b.id === stay.bedId);

  if (!hostel || !traveller || !room || !bed) return null;

  return { stay, hostel, traveller, room, bed };
}
