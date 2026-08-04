import { getState, updateState, type LiveDbState } from "@/data/persist/live-db";
import type { Stay, Traveller } from "@/lib/types";

export function getLiveStay(stayId: string): Stay | null {
  return getState().stays[stayId] ?? null;
}

export function listLiveStays(): Stay[] {
  return Object.values(getState().stays);
}

export function listLiveStaysForHostel(hostelId: string): Stay[] {
  return listLiveStays().filter((s) => s.hostelId === hostelId);
}

export function findLiveStayByAccess(
  hostelId: string,
  pin: string,
): Stay | null {
  const trimmed = pin.trim();
  if (!/^\d{6}$/.test(trimmed)) return null;
  const now = new Date();
  return (
    listLiveStays().find(
      (s) =>
        s.hostelId === hostelId &&
        s.demoPin === trimmed &&
        new Date(s.accessExpiresAt) > now &&
        s.status !== "checked-out",
    ) ?? null
  );
}

/**
 * Desk check-in unlocks the guest app. If the stay was created with a deferred
 * PIN (Arrivals assign), the PIN is minted here — reception hands it over live.
 */
export function checkInStay(stayId: string, now = new Date()): Stay | null {
  return updateState((state) => {
    const current = state.stays[stayId];
    if (!current) return null;
    if (current.status === "checked-out") return null;

    const needsPin = !/^\d{6}$/.test(current.demoPin);
    const next: Stay = {
      ...current,
      demoPin: needsPin
        ? pickUniqueStayPin(state, current.hostelId)
        : current.demoPin,
      status: "checked-in",
      checkIn: now.toISOString(),
    };
    state.stays[stayId] = next;
    return next;
  });
}

/** Demo helper — put a stay back to pending for the desk story. */
export function resetStayToUpcoming(
  stayId: string,
  checkInIso: string,
): Stay | null {
  return updateState((state) => {
    const current = state.stays[stayId];
    if (!current) return null;
    const next: Stay = {
      ...current,
      status: "upcoming",
      checkIn: checkInIso,
    };
    state.stays[stayId] = next;
    return next;
  });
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

function randomSixDigitPin(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function pickUniqueStayPin(state: LiveDbState, hostelId: string): string {
  const taken = new Set(
    Object.values(state.stays)
      .filter((s) => s.hostelId === hostelId)
      .map((s) => s.demoPin),
  );
  let pin = randomSixDigitPin();
  while (taken.has(pin)) {
    pin = randomSixDigitPin();
  }
  return pin;
}

/** Six-digit demo PIN, unique among that hostel's stays. */
export function generateUniqueStayPin(hostelId: string): string {
  return pickUniqueStayPin(getState(), hostelId);
}

export function createStay(input: {
  hostelId: string;
  firstName: string;
  roomId: string;
  bedId: string;
  checkIn: string;
  checkOut: string;
  status?: Stay["status"];
  /**
   * When true, PIN is blank until check-in — matches the sales story
   * “credentials only when they arrive”.
   */
  deferPin?: boolean;
}): { stay: Stay; traveller: Traveller } {
  return updateState((state) => {
    const stamp = Date.now().toString(36);
    const rand = Math.random().toString(36).slice(2, 6);

    const travellerId = `trv_${stamp}_${rand}`;
    const traveller: Traveller = {
      id: travellerId,
      firstName: input.firstName.trim(),
      languages: [],
    };
    state.travellers[travellerId] = traveller;

    const accessExpiresAt = new Date(
      new Date(input.checkOut).getTime() + 24 * 60 * 60 * 1000,
    ).toISOString();

    const stayId = `stay_${stamp}_${rand}`;
    const stay: Stay = {
      id: stayId,
      hostelId: input.hostelId,
      travellerId,
      roomId: input.roomId,
      bedId: input.bedId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      status: input.status ?? "upcoming",
      demoPin: input.deferPin
        ? ""
        : pickUniqueStayPin(state, input.hostelId),
      accessExpiresAt,
    };
    state.stays[stayId] = stay;

    return { stay, traveller };
  });
}

/** True when reception can show / hand over a stay PIN. */
export function hasIssuedStayPin(stay: Stay): boolean {
  return /^\d{6}$/.test(stay.demoPin);
}

/** Ends a stay's access immediately — e.g. revoking an issued invite. */
export function revokeStay(stayId: string): Stay | null {
  return updateState((state) => {
    const current = state.stays[stayId];
    if (!current) return null;
    const next: Stay = {
      ...current,
      status: "checked-out",
      accessExpiresAt: new Date().toISOString(),
    };
    state.stays[stayId] = next;
    return next;
  });
}

/** Normal desk checkout — frees the bed for Arrivals assign. */
export function checkoutStay(stayId: string): Stay | null {
  return updateState((state) => {
    const current = state.stays[stayId];
    if (!current) return null;
    if (current.status !== "checked-in") return null;
    const next: Stay = { ...current, status: "checked-out" };
    state.stays[stayId] = next;
    return next;
  });
}
