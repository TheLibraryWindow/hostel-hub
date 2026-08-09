/**
 * Dual-run stay / traveller facade:
 * - DATABASE_URL set → Postgres (usePostgresStays)
 * - otherwise → live-db JSON (sync wrapped in Promise.resolve)
 *
 * Pure helpers (isStayUnlocked, stayBalanceDue, …) stay on demo/stay-store.
 */
import {
  beds as allBeds,
  rooms as allRooms,
} from "@/data/demo/seed";
import {
  checkInStay as checkInStayLive,
  checkoutStay as checkoutStayLive,
  createStay as createStayLive,
  findLiveStayByAccess,
  findTravellersByName as findTravellersByNameLive,
  generateUniqueStayPin as generateUniqueStayPinLive,
  getActiveStaysLive,
  getLiveStay,
  getPendingStaysLive,
  listLiveStaysForHostel,
  listPastStaysForTraveller as listPastStaysForTravellerLive,
  resetStayToUpcoming as resetStayToUpcomingLive,
  revokeStay as revokeStayLive,
  updateStayFolio as updateStayFolioLive,
  updateTravellerDeskProfile as updateTravellerDeskProfileLive,
} from "@/data/demo/stay-store";
import { getStaffHostel } from "@/data/demo/staff-store";
import {
  checkInStayPg,
  checkoutStayPg,
  createStayPg,
  findStayByAccessPg,
  findTravellersByNamePg,
  generateUniqueStayPinPg,
  getActiveStaysPg,
  getPendingStaysPg,
  getStayPg,
  getTravellerPg,
  listPastStaysForTravellerPg,
  listStaysForHostelPg,
  resetStayToUpcomingPg,
  revokeStayPg,
  updateStayFolioPg,
  updateTravellerDeskProfilePg,
} from "@/data/pg/stay-store";
import { getState } from "@/data/persist/live-db";
import { usePostgresStays } from "@/lib/flags";
import type {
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

function findHostelByCode(hostelCode: string) {
  const code = hostelCode.trim().toLowerCase();
  return (
    Object.values(getState().hostels).find(
      (h) => h.code.toLowerCase() === code,
    ) ?? null
  );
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

export async function findStayByHostelCodeAndPin(
  hostelCode: string,
  pin: string,
): Promise<Stay | null> {
  const hostel = findHostelByCode(hostelCode);
  if (!hostel) return null;
  return findStayByAccess(hostel.id, pin);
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

  const hostel = getStaffHostel(stay.hostelId);
  const traveller = await getTraveller(stay.travellerId);
  const room = allRooms.find((r) => r.id === stay.roomId);
  const bed = allBeds.find((b) => b.id === stay.bedId);

  if (!hostel || !traveller || !room || !bed) return null;

  return { stay, hostel, traveller, room, bed };
}
