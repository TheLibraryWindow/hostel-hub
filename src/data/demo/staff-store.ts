import { hostels as seedHostels } from "@/data/demo/seed";
import { getState, updateState } from "@/data/persist/live-db";
import {
  LEAN_HOUSE_OPS_MODULES,
  normalizeHouseOpsModules,
} from "@/lib/house-ops-modules";
import type {
  Announcement,
  AnnouncementPriority,
  HandoverNote,
  Hostel,
  HouseInfoCard,
  HouseInfoIconId,
  HouseOpsModules,
} from "@/lib/types";

export type HostelProfilePatch = Partial<
  Pick<
    Hostel,
    | "name"
    | "city"
    | "neighbourhood"
    | "country"
    | "address"
    | "description"
    | "wifiNetwork"
    | "wifiPassword"
    | "receptionHours"
    | "checkInTime"
    | "checkoutTime"
    | "breakfastInfo"
    | "kitchenHours"
    | "quietHours"
    | "laundryInfo"
    | "luggageStorage"
    | "entryNotes"
    | "buildingDoorCode"
    | "roomDoorCode"
    | "keyInstructions"
    | "receptionPhone"
    | "emergencyContact"
    | "evacuationGuidance"
    | "houseOpsModules"
    | "wheelConfig"
  >
>;

export function getStaffHostel(hostelId: string): Hostel | null {
  return getState().hostels[hostelId] ?? null;
}

export function listStaffAnnouncements(hostelId: string): Announcement[] {
  return getState()
    .announcements.filter((a) => a.hostelId === hostelId)
    .sort(
      (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
    );
}

export function listHouseInfoCards(hostelId: string): HouseInfoCard[] {
  return getState()
    .houseInfoCards.filter((c) => c.hostelId === hostelId)
    .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
}

export function updateHouseContent(
  hostelId: string,
  patch: Partial<
    Pick<
      Hostel,
      | "wifiNetwork"
      | "wifiPassword"
      | "receptionHours"
      | "checkInTime"
      | "checkoutTime"
      | "breakfastInfo"
      | "kitchenHours"
      | "quietHours"
      | "laundryInfo"
      | "luggageStorage"
      | "entryNotes"
    >
  >,
): Hostel | null {
  return updateHostelProfile(hostelId, patch);
}

export function updateHostelProfile(
  hostelId: string,
  patch: HostelProfilePatch,
): Hostel | null {
  return updateState((state) => {
    const current = state.hostels[hostelId];
    if (!current) return null;
    const next = { ...current, ...patch };
    if (patch.houseOpsModules) {
      next.houseOpsModules = normalizeHouseOpsModules(patch.houseOpsModules);
    }
    state.hostels[hostelId] = next;
    return next;
  });
}

export function updateHouseOpsModules(
  hostelId: string,
  modules: HouseOpsModules,
): Hostel | null {
  return updateHostelProfile(hostelId, {
    houseOpsModules: normalizeHouseOpsModules(modules),
  });
}

/** Blank template so staff can preview onboarding a new hostel in the demo. */
export function applyBlankHostelTemplate(hostelId: string): Hostel | null {
  return updateState((state) => {
    const current = state.hostels[hostelId];
    if (!current) return null;
    const next: Hostel = {
      ...current,
      name: "Your Hostel",
      city: "Your city",
      neighbourhood: "Neighbourhood",
      country: "Country",
      address: "Street address",
      description: "A short welcome guests will see when they arrive.",
      wifiNetwork: "Guest-WiFi",
      wifiPassword: "change-me",
      receptionHours: "08:00 – 22:00",
      checkInTime: "15:00",
      checkoutTime: "11:00",
      breakfastInfo: "Add breakfast details for guests.",
      kitchenHours: "07:00 – 22:00",
      quietHours: "23:00 – 07:00",
      laundryInfo: "Add laundry details.",
      luggageStorage: "Add luggage storage details.",
      buildingDoorCode: "0000",
      roomDoorCode: "0000",
      keyInstructions: "Explain how guests enter the building and room.",
      entryNotes: "Any late-arrival notes for the desk.",
      receptionPhone: "",
      emergencyContact: "",
      evacuationGuidance: "",
      houseOpsModules: { ...LEAN_HOUSE_OPS_MODULES },
    };
    state.hostels[hostelId] = next;
    return next;
  });
}

export function resetHostelToSeed(hostelId: string): Hostel | null {
  const seedHostel = seedHostels.find((h) => h.id === hostelId);
  if (!seedHostel) return null;
  const snapshot = structuredClone(seedHostel);
  return updateState((state) => {
    state.hostels[hostelId] = snapshot;
    return snapshot;
  });
}

export function publishAnnouncement(input: {
  hostelId: string;
  title: string;
  message: string;
  priority?: AnnouncementPriority;
  actionLabel?: string;
  actionHref?: string;
}): Announcement {
  return updateState((state) => {
    const now = new Date();
    const ends = new Date(now);
    ends.setHours(23, 59, 0, 0);
    const announcement: Announcement = {
      id: `ann_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      title: input.title.trim(),
      message: input.message.trim(),
      priority: input.priority ?? "normal",
      startsAt: now.toISOString(),
      endsAt: ends.toISOString(),
      actionLabel: input.actionLabel,
      actionHref: input.actionHref,
    };
    state.announcements = [announcement, ...state.announcements];
    return announcement;
  });
}

export function createHouseInfoCard(input: {
  hostelId: string;
  title: string;
  body: string;
  iconId: HouseInfoIconId;
}): HouseInfoCard {
  return updateState((state) => {
    const existing = state.houseInfoCards.filter(
      (c) => c.hostelId === input.hostelId,
    );
    const maxOrder = existing.reduce((m, c) => Math.max(m, c.sortOrder), 0);
    const card: HouseInfoCard = {
      id: `info_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      title: input.title.trim(),
      body: input.body.trim(),
      iconId: input.iconId,
      sortOrder: maxOrder + 10,
      updatedAt: new Date().toISOString(),
    };
    state.houseInfoCards = [...state.houseInfoCards, card];
    return card;
  });
}

export function updateHouseInfoCard(
  hostelId: string,
  cardId: string,
  patch: Partial<Pick<HouseInfoCard, "title" | "body" | "iconId" | "sortOrder">>,
): HouseInfoCard | null {
  return updateState((state) => {
    const idx = state.houseInfoCards.findIndex(
      (c) => c.id === cardId && c.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const current = state.houseInfoCards[idx];
    const next: HouseInfoCard = {
      ...current,
      ...patch,
      title: patch.title !== undefined ? patch.title.trim() : current.title,
      body: patch.body !== undefined ? patch.body.trim() : current.body,
      updatedAt: new Date().toISOString(),
    };
    state.houseInfoCards = [
      ...state.houseInfoCards.slice(0, idx),
      next,
      ...state.houseInfoCards.slice(idx + 1),
    ];
    return next;
  });
}

export function deleteHouseInfoCard(hostelId: string, cardId: string): boolean {
  return updateState((state) => {
    const before = state.houseInfoCards.length;
    state.houseInfoCards = state.houseInfoCards.filter(
      (c) => !(c.id === cardId && c.hostelId === hostelId),
    );
    return state.houseInfoCards.length < before;
  });
}

export function moveHouseInfoCard(
  hostelId: string,
  cardId: string,
  direction: "up" | "down",
): boolean {
  const cards = listHouseInfoCards(hostelId);
  const index = cards.findIndex((c) => c.id === cardId);
  if (index < 0) return false;
  const swapWith = direction === "up" ? index - 1 : index + 1;
  if (swapWith < 0 || swapWith >= cards.length) return false;

  const a = cards[index];
  const b = cards[swapWith];
  const orderA = a.sortOrder;
  updateHouseInfoCard(hostelId, a.id, { sortOrder: b.sortOrder });
  updateHouseInfoCard(hostelId, b.id, { sortOrder: orderA });
  return true;
}

function sortHandoverNotes(notes: HandoverNote[]): HandoverNote[] {
  return [...notes].sort((a, b) => {
    if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/** Open notes first (pinned → newest), then resolved. */
export function listHandoverNotes(hostelId: string): HandoverNote[] {
  return sortHandoverNotes(
    getState().handoverNotes.filter((n) => n.hostelId === hostelId),
  );
}

export function createHandoverNote(input: {
  hostelId: string;
  body: string;
  authorLabel?: string;
  pinned?: boolean;
}): HandoverNote {
  return updateState((state) => {
    const note: HandoverNote = {
      id: `ho_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      body: input.body.trim(),
      authorLabel: (input.authorLabel ?? "Desk").trim() || "Desk",
      createdAt: new Date().toISOString(),
      pinned: Boolean(input.pinned),
      resolved: false,
    };
    state.handoverNotes = [note, ...state.handoverNotes];
    return note;
  });
}

export function setHandoverNotePinned(
  hostelId: string,
  noteId: string,
  pinned: boolean,
): HandoverNote | null {
  return updateState((state) => {
    const idx = state.handoverNotes.findIndex(
      (n) => n.id === noteId && n.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: HandoverNote = { ...state.handoverNotes[idx], pinned };
    state.handoverNotes = [
      ...state.handoverNotes.slice(0, idx),
      next,
      ...state.handoverNotes.slice(idx + 1),
    ];
    return next;
  });
}

export function setHandoverNoteResolved(
  hostelId: string,
  noteId: string,
  resolved: boolean,
): HandoverNote | null {
  return updateState((state) => {
    const idx = state.handoverNotes.findIndex(
      (n) => n.id === noteId && n.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: HandoverNote = {
      ...state.handoverNotes[idx],
      resolved,
      resolvedAt: resolved ? new Date().toISOString() : undefined,
    };
    state.handoverNotes = [
      ...state.handoverNotes.slice(0, idx),
      next,
      ...state.handoverNotes.slice(idx + 1),
    ];
    return next;
  });
}

/** Guest-facing reads can optionally prefer staff-edited hostel/announcements. */
export function getLiveHostel(hostelId: string): Hostel | null {
  return getStaffHostel(hostelId);
}

export function getLiveAnnouncements(hostelId: string, now = new Date()): Announcement[] {
  return listStaffAnnouncements(hostelId).filter(
    (a) => new Date(a.startsAt) <= now && new Date(a.endsAt) >= now,
  );
}

export function getLiveHouseInfoCards(hostelId: string): HouseInfoCard[] {
  return listHouseInfoCards(hostelId);
}
