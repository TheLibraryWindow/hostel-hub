import {
  announcements as seedAnnouncements,
  hostels as seedHostels,
} from "@/data/demo/seed";
import type { Announcement, AnnouncementPriority, Hostel } from "@/lib/types";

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
  hostelById.set(hostelId, next);
  return next;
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

/** Guest-facing reads can optionally prefer staff-edited hostel/announcements. */
export function getLiveHostel(hostelId: string): Hostel | null {
  return getStaffHostel(hostelId);
}

export function getLiveAnnouncements(hostelId: string, now = new Date()): Announcement[] {
  return listStaffAnnouncements(hostelId).filter(
    (a) => new Date(a.startsAt) <= now && new Date(a.endsAt) >= now,
  );
}
