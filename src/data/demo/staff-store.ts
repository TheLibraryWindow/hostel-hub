import {
  announcements as seedAnnouncements,
  handoverNotes as seedHandoverNotes,
  hostels as seedHostels,
  houseInfoCards as seedHouseInfoCards,
} from "@/data/demo/seed";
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

/** Mutable demo copies so reception can edit house content without a database. */
const hostelById = new Map<string, Hostel>(
  seedHostels.map((h) => [h.id, structuredClone(h)]),
);

const seedSnapshot = new Map<string, Hostel>(
  seedHostels.map((h) => [h.id, structuredClone(h)]),
);

let announcementList: Announcement[] = seedAnnouncements.map((a) =>
  structuredClone(a),
);

let houseInfoCardList: HouseInfoCard[] = seedHouseInfoCards.map((c) =>
  structuredClone(c),
);

let handoverNoteList: HandoverNote[] = seedHandoverNotes.map((n) =>
  structuredClone(n),
);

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
  >
>;

export function getStaffHostel(hostelId: string): Hostel | null {
  return hostelById.get(hostelId) ?? null;
}

export function listStaffAnnouncements(hostelId: string): Announcement[] {
  return announcementList
    .filter((a) => a.hostelId === hostelId)
    .sort(
      (a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime(),
    );
}

export function listHouseInfoCards(hostelId: string): HouseInfoCard[] {
  return houseInfoCardList
    .filter((c) => c.hostelId === hostelId)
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
  const current = hostelById.get(hostelId);
  if (!current) return null;
  const next = { ...current, ...patch };
  if (patch.houseOpsModules) {
    next.houseOpsModules = normalizeHouseOpsModules(patch.houseOpsModules);
  }
  hostelById.set(hostelId, next);
  return next;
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
  const current = hostelById.get(hostelId);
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
  hostelById.set(hostelId, next);
  return next;
}

export function resetHostelToSeed(hostelId: string): Hostel | null {
  const snap = seedSnapshot.get(hostelId);
  if (!snap) return null;
  const next = structuredClone(snap);
  hostelById.set(hostelId, next);
  return next;
}

export function publishAnnouncement(input: {
  hostelId: string;
  title: string;
  message: string;
  priority?: AnnouncementPriority;
  actionLabel?: string;
  actionHref?: string;
}): Announcement {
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
  announcementList = [announcement, ...announcementList];
  return announcement;
}

export function createHouseInfoCard(input: {
  hostelId: string;
  title: string;
  body: string;
  iconId: HouseInfoIconId;
}): HouseInfoCard {
  const existing = listHouseInfoCards(input.hostelId);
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
  houseInfoCardList = [...houseInfoCardList, card];
  return card;
}

export function updateHouseInfoCard(
  hostelId: string,
  cardId: string,
  patch: Partial<Pick<HouseInfoCard, "title" | "body" | "iconId" | "sortOrder">>,
): HouseInfoCard | null {
  const idx = houseInfoCardList.findIndex(
    (c) => c.id === cardId && c.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: HouseInfoCard = {
    ...houseInfoCardList[idx],
    ...patch,
    title: patch.title !== undefined ? patch.title.trim() : houseInfoCardList[idx].title,
    body: patch.body !== undefined ? patch.body.trim() : houseInfoCardList[idx].body,
    updatedAt: new Date().toISOString(),
  };
  houseInfoCardList = [
    ...houseInfoCardList.slice(0, idx),
    next,
    ...houseInfoCardList.slice(idx + 1),
  ];
  return next;
}

export function deleteHouseInfoCard(hostelId: string, cardId: string): boolean {
  const before = houseInfoCardList.length;
  houseInfoCardList = houseInfoCardList.filter(
    (c) => !(c.id === cardId && c.hostelId === hostelId),
  );
  return houseInfoCardList.length < before;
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
    handoverNoteList.filter((n) => n.hostelId === hostelId),
  );
}

export function createHandoverNote(input: {
  hostelId: string;
  body: string;
  authorLabel?: string;
  pinned?: boolean;
}): HandoverNote {
  const note: HandoverNote = {
    id: `ho_${Date.now().toString(36)}`,
    hostelId: input.hostelId,
    body: input.body.trim(),
    authorLabel: (input.authorLabel ?? "Desk").trim() || "Desk",
    createdAt: new Date().toISOString(),
    pinned: Boolean(input.pinned),
    resolved: false,
  };
  handoverNoteList = [note, ...handoverNoteList];
  return note;
}

export function setHandoverNotePinned(
  hostelId: string,
  noteId: string,
  pinned: boolean,
): HandoverNote | null {
  const idx = handoverNoteList.findIndex(
    (n) => n.id === noteId && n.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: HandoverNote = { ...handoverNoteList[idx], pinned };
  handoverNoteList = [
    ...handoverNoteList.slice(0, idx),
    next,
    ...handoverNoteList.slice(idx + 1),
  ];
  return next;
}

export function setHandoverNoteResolved(
  hostelId: string,
  noteId: string,
  resolved: boolean,
): HandoverNote | null {
  const idx = handoverNoteList.findIndex(
    (n) => n.id === noteId && n.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: HandoverNote = {
    ...handoverNoteList[idx],
    resolved,
    resolvedAt: resolved ? new Date().toISOString() : undefined,
  };
  handoverNoteList = [
    ...handoverNoteList.slice(0, idx),
    next,
    ...handoverNoteList.slice(idx + 1),
  ];
  return next;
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
