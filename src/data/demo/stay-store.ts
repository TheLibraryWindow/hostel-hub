import { gardenStays } from "@/data/demo/garden-occupancy";
import type { Stay } from "@/lib/types";

/** Mutable demo stays so reception can check guests in without a database. */
const stayById = new Map<string, Stay>(
  gardenStays.map((s) => [s.id, structuredClone(s)]),
);

export function getLiveStay(stayId: string): Stay | null {
  return stayById.get(stayId) ?? null;
}

export function listLiveStays(): Stay[] {
  return [...stayById.values()];
}

export function listLiveStaysForHostel(hostelId: string): Stay[] {
  return listLiveStays().filter((s) => s.hostelId === hostelId);
}

export function findLiveStayByAccess(
  hostelId: string,
  pin: string,
): Stay | null {
  const now = new Date();
  return (
    listLiveStays().find(
      (s) =>
        s.hostelId === hostelId &&
        s.demoPin === pin.trim() &&
        new Date(s.accessExpiresAt) > now &&
        s.status !== "checked-out",
    ) ?? null
  );
}

export function checkInStay(stayId: string, now = new Date()): Stay | null {
  const current = stayById.get(stayId);
  if (!current) return null;
  if (current.status === "checked-out") return null;

  const next: Stay = {
    ...current,
    status: "checked-in",
    checkIn: now.toISOString(),
  };
  stayById.set(stayId, next);
  return next;
}

/** Demo helper — put a stay back to pending for the desk story. */
export function resetStayToUpcoming(
  stayId: string,
  checkInIso: string,
): Stay | null {
  const current = stayById.get(stayId);
  if (!current) return null;
  const next: Stay = {
    ...current,
    status: "upcoming",
    checkIn: checkInIso,
  };
  stayById.set(stayId, next);
  return next;
}

export function getActiveStaysLive(hostelId: string, now = new Date()) {
  return listLiveStaysForHostel(hostelId).filter(
    (s) =>
      s.status === "checked-in" &&
      new Date(s.checkIn) <= now &&
      new Date(s.checkOut) >= now,
  );
}

export function getPendingStaysLive(hostelId: string, now = new Date()) {
  return listLiveStaysForHostel(hostelId).filter(
    (s) =>
      s.status === "upcoming" &&
      new Date(s.checkOut) >= now &&
      new Date(s.accessExpiresAt) > now,
  );
}

export function isStayUnlocked(stay: Stay): boolean {
  return stay.status === "checked-in";
}
