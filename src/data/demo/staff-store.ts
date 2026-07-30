import { announcements as seedAnnouncements, hostels as seedHostels } from "@/data/demo/seed";
import type { Announcement, AnnouncementPriority, Hostel } from "@/lib/types";

/** Mutable demo copies so reception can edit house content without a database. */
const hostelById = new Map<string, Hostel>(
  seedHostels.map((h) => [h.id, structuredClone(h)]),
);

let announcementList: Announcement[] = seedAnnouncements.map((a) => structuredClone(a));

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
  const current = hostelById.get(hostelId);
  if (!current) return null;
  const next = { ...current, ...patch };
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
