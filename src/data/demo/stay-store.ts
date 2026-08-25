import { getState, updateState, type LiveDbState } from "@/data/persist/live-db";
import type {
  Stay,
  StayPaymentStatus,
  Traveller,
} from "@/lib/types";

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
        s.status !== "checked-out" &&
        (s.status === "checked-in" || new Date(s.accessExpiresAt) > now),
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

/** Stays that still hold a bed — in-house or assigned pending check-in. */
export function listOccupyingStaysLive(hostelId: string, now = new Date()) {
  return listLiveStaysForHostel(hostelId).filter(
    (s) =>
      (s.status === "checked-in" || s.status === "upcoming") &&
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

export function normalizeGuestName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/** Match desk CRM travellers by first name within a hostel. */
export function findTravellersByName(
  hostelId: string,
  guestName: string,
): Traveller[] {
  const needle = normalizeGuestName(guestName);
  if (!needle) return [];
  const state = getState();
  const travellerIds = new Set(
    Object.values(state.stays)
      .filter((s) => s.hostelId === hostelId)
      .map((s) => s.travellerId),
  );
  return [...travellerIds]
    .map((id) => state.travellers[id])
    .filter((t): t is Traveller => Boolean(t))
    .filter((t) => normalizeGuestName(t.firstName) === needle);
}

export function listPastStaysForTraveller(
  hostelId: string,
  travellerId: string,
  excludeStayId?: string,
): Stay[] {
  return listLiveStaysForHostel(hostelId)
    .filter(
      (s) =>
        s.travellerId === travellerId &&
        s.status === "checked-out" &&
        s.id !== excludeStayId,
    )
    .sort(
      (a, b) =>
        new Date(b.checkOut).getTime() - new Date(a.checkOut).getTime(),
    );
}

export function derivePaymentStatus(
  totalCharge: number,
  paidAmount: number,
  explicit?: StayPaymentStatus,
): StayPaymentStatus {
  if (explicit === "comped") return "comped";
  if (totalCharge <= 0) return "paid";
  if (paidAmount <= 0) return "unpaid";
  if (paidAmount + 0.001 >= totalCharge) return "paid";
  return "partial";
}

export function stayBalanceDue(stay: Stay): number {
  const total = stay.totalCharge ?? 0;
  const paid = stay.paidAmount ?? 0;
  if (stay.paymentStatus === "comped") return 0;
  return Math.max(0, Math.round((total - paid) * 100) / 100);
}

export function updateTravellerDeskProfile(
  travellerId: string,
  patch: {
    deskNotes?: string;
    tags?: string[];
    blacklisted?: boolean;
    blacklistReason?: string;
  },
): Traveller | null {
  return updateState((state) => {
    const current = state.travellers[travellerId];
    if (!current) return null;
    const next: Traveller = {
      ...current,
      deskNotes:
        patch.deskNotes !== undefined
          ? patch.deskNotes.trim() || undefined
          : current.deskNotes,
      tags:
        patch.tags !== undefined
          ? patch.tags.map((t) => t.trim()).filter(Boolean)
          : current.tags,
      blacklisted:
        patch.blacklisted !== undefined
          ? patch.blacklisted
          : current.blacklisted,
      blacklistReason:
        patch.blacklistReason !== undefined
          ? patch.blacklistReason.trim() || undefined
          : current.blacklistReason,
    };
    if (next.blacklisted === false) {
      delete next.blacklistReason;
    }
    state.travellers[travellerId] = next;
    return next;
  });
}

export function updateStayFolio(
  stayId: string,
  patch: {
    totalCharge?: number;
    paidAmount?: number;
    paymentStatus?: StayPaymentStatus;
    folioNote?: string;
    markPaid?: boolean;
  },
): Stay | null {
  return updateState((state) => {
    const current = state.stays[stayId];
    if (!current) return null;

    let totalCharge = patch.totalCharge ?? current.totalCharge ?? 0;
    let paidAmount = patch.paidAmount ?? current.paidAmount ?? 0;
    let paymentStatus =
      patch.paymentStatus ?? current.paymentStatus ?? "unpaid";

    if (patch.markPaid) {
      paidAmount = totalCharge;
      paymentStatus = totalCharge <= 0 ? "paid" : "paid";
    } else if (patch.paymentStatus === "comped") {
      paymentStatus = "comped";
    } else {
      paymentStatus = derivePaymentStatus(totalCharge, paidAmount, paymentStatus);
    }

    const next: Stay = {
      ...current,
      totalCharge,
      paidAmount,
      paymentStatus,
      folioNote:
        patch.folioNote !== undefined
          ? patch.folioNote.trim() || undefined
          : current.folioNote,
    };
    state.stays[stayId] = next;
    return next;
  });
}

function findReusableTraveller(
  state: LiveDbState,
  hostelId: string,
  firstName: string,
): Traveller | null {
  const needle = normalizeGuestName(firstName);
  if (!needle) return null;
  const ids = new Set(
    Object.values(state.stays)
      .filter((s) => s.hostelId === hostelId)
      .map((s) => s.travellerId),
  );
  for (const id of ids) {
    const t = state.travellers[id];
    if (t && normalizeGuestName(t.firstName) === needle) return t;
  }
  return null;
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
  totalCharge?: number;
  paidAmount?: number;
}): { stay: Stay; traveller: Traveller } {
  return updateState((state) => {
    const stamp = Date.now().toString(36);
    const rand = Math.random().toString(36).slice(2, 6);

    const existing = findReusableTraveller(
      state,
      input.hostelId,
      input.firstName,
    );
    let traveller: Traveller;
    if (existing) {
      traveller = existing;
    } else {
      const travellerId = `trv_${stamp}_${rand}`;
      traveller = {
        id: travellerId,
        firstName: input.firstName.trim(),
        languages: [],
      };
      state.travellers[travellerId] = traveller;
    }

    const accessExpiresAt = new Date(
      new Date(input.checkOut).getTime() + 24 * 60 * 60 * 1000,
    ).toISOString();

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

    const stayId = `stay_${stamp}_${rand}`;
    const stay: Stay = {
      id: stayId,
      hostelId: input.hostelId,
      travellerId: traveller.id,
      roomId: input.roomId,
      bedId: input.bedId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      status: input.status ?? "upcoming",
      demoPin: input.deferPin
        ? ""
        : pickUniqueStayPin(state, input.hostelId),
      accessExpiresAt,
      totalCharge,
      paidAmount,
      paymentStatus: derivePaymentStatus(totalCharge, paidAmount),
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

/** Keep a checked-in demo stay unlockable after seed dates drift. */
export function ensureStayAccessWindowLive(stayId: string, now = new Date()): Stay | null {
  return updateState((state) => {
    const current = state.stays[stayId];
    if (!current || current.status !== "checked-in") return current ?? null;
    if (
      new Date(current.accessExpiresAt) > now &&
      new Date(current.checkOut) >= now
    ) {
      return current;
    }
    const checkOut = new Date(now);
    checkOut.setDate(checkOut.getDate() + 2);
    checkOut.setHours(11, 0, 0, 0);
    const accessExpiresAt = new Date(checkOut);
    accessExpiresAt.setDate(accessExpiresAt.getDate() + 1);
    const next: Stay = {
      ...current,
      checkOut: checkOut.toISOString(),
      accessExpiresAt: accessExpiresAt.toISOString(),
    };
    state.stays[stayId] = next;
    return next;
  });
}
