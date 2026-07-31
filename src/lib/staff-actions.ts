"use server";

import {
  applyBlankHostelTemplate,
  createHandoverNote,
  createHouseInfoCard,
  deleteHouseInfoCard,
  listHouseInfoCards,
  moveHouseInfoCard,
  publishAnnouncement,
  resetHostelToSeed,
  setHandoverNotePinned,
  setHandoverNoteResolved,
  updateHostelProfile,
  updateHouseInfoCard,
} from "@/data/demo/staff-store";
import { checkInStay, resetStayToUpcoming } from "@/data/demo/stay-store";
import { verifyStaffAccess } from "@/data/demo/seed";
import { guestInfoHref, STAFF_SESSION_COOKIE } from "@/lib/guest";
import type { HouseInfoIconId } from "@/lib/types";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export type StaffAccessState = {
  error?: string;
};

export async function authenticateStaff(
  _prev: StaffAccessState,
  formData: FormData,
): Promise<StaffAccessState> {
  const hostelCode = String(formData.get("hostelCode") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();

  if (!hostelCode || !pin) {
    return { error: "Enter the hostel code and staff PIN." };
  }

  const hostel = verifyStaffAccess(hostelCode, pin);
  if (!hostel) {
    return {
      error:
        "Those staff credentials don’t match. Use the demo hostel code and staff PIN from the README.",
    };
  }

  const jar = await cookies();
  jar.set(STAFF_SESSION_COOKIE, hostel.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });

  redirect("/staff");
}

export async function clearStaffSession() {
  const jar = await cookies();
  jar.delete(STAFF_SESSION_COOKIE);
  redirect("/staff/access");
}

export async function getStaffHostelId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(STAFF_SESSION_COOKIE)?.value ?? null;
}

export type StaffFormState = {
  error?: string;
  success?: string;
};

function revalidateGuestAndStaff() {
  revalidatePath("/staff");
  revalidatePath("/staff/admin");
  revalidatePath("/staff/admin/profile");
  revalidatePath("/staff/admin/appearance");
  revalidatePath("/staff/admin/essentials");
  revalidatePath("/staff/admin/guide");
  revalidatePath("/staff/invite");
  revalidatePath("/staff/guests");
  revalidatePath("/guest");
  revalidatePath("/guest/info");
  revalidatePath("/guest/out");
  revalidatePath("/guest/meet");
  revalidatePath("/guest/you");
  revalidatePath("/guest/access");
}

function formString(formData: FormData, key: string): string | undefined {
  if (!formData.has(key)) return undefined;
  return String(formData.get(key) ?? "").trim();
}

function formNullableCode(formData: FormData, key: string): string | null | undefined {
  if (!formData.has(key)) return undefined;
  const value = String(formData.get(key) ?? "").trim();
  return value || null;
}

export async function saveHouseContent(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  updateHostelProfile(hostelId, {
    wifiNetwork: formString(formData, "wifiNetwork") ?? "",
    wifiPassword: formString(formData, "wifiPassword") ?? "",
    receptionHours: formString(formData, "receptionHours") ?? "",
    checkInTime: formString(formData, "checkInTime") ?? "",
    checkoutTime: formString(formData, "checkoutTime") ?? "",
    breakfastInfo: formString(formData, "breakfastInfo") ?? "",
    kitchenHours: formString(formData, "kitchenHours") ?? "",
    quietHours: formString(formData, "quietHours") ?? "",
    laundryInfo: formString(formData, "laundryInfo") ?? "",
    luggageStorage: formString(formData, "luggageStorage") ?? "",
    entryNotes: formString(formData, "entryNotes") ?? "",
    buildingDoorCode: formNullableCode(formData, "buildingDoorCode") ?? null,
    roomDoorCode: formNullableCode(formData, "roomDoorCode") ?? null,
    keyInstructions: formString(formData, "keyInstructions") ?? "",
    receptionPhone: formString(formData, "receptionPhone") ?? "",
    emergencyContact: formString(formData, "emergencyContact") ?? "",
    evacuationGuidance: formString(formData, "evacuationGuidance") ?? "",
  });

  revalidateGuestAndStaff();
  return { success: "Stay essentials updated for the demo." };
}

export async function saveHostelProfile(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const name = formString(formData, "name");
  if (name !== undefined && name.length < 2) {
    return { error: "Give the hostel a name guests will recognise." };
  }

  const patch: Parameters<typeof updateHostelProfile>[1] = {};
  if (name !== undefined) patch.name = name;

  const city = formString(formData, "city");
  if (city !== undefined) patch.city = city;
  const neighbourhood = formString(formData, "neighbourhood");
  if (neighbourhood !== undefined) patch.neighbourhood = neighbourhood;
  const country = formString(formData, "country");
  if (country !== undefined) patch.country = country;
  const address = formString(formData, "address");
  if (address !== undefined) patch.address = address;
  const description = formString(formData, "description");
  if (description !== undefined) patch.description = description;

  const wifiNetwork = formString(formData, "wifiNetwork");
  if (wifiNetwork !== undefined) patch.wifiNetwork = wifiNetwork;
  const wifiPassword = formString(formData, "wifiPassword");
  if (wifiPassword !== undefined) patch.wifiPassword = wifiPassword;
  const receptionHours = formString(formData, "receptionHours");
  if (receptionHours !== undefined) patch.receptionHours = receptionHours;
  const checkInTime = formString(formData, "checkInTime");
  if (checkInTime !== undefined) patch.checkInTime = checkInTime;
  const checkoutTime = formString(formData, "checkoutTime");
  if (checkoutTime !== undefined) patch.checkoutTime = checkoutTime;

  const buildingDoorCode = formNullableCode(formData, "buildingDoorCode");
  if (buildingDoorCode !== undefined) patch.buildingDoorCode = buildingDoorCode;
  const roomDoorCode = formNullableCode(formData, "roomDoorCode");
  if (roomDoorCode !== undefined) patch.roomDoorCode = roomDoorCode;

  const keyInstructions = formString(formData, "keyInstructions");
  if (keyInstructions !== undefined) patch.keyInstructions = keyInstructions;
  const entryNotes = formString(formData, "entryNotes");
  if (entryNotes !== undefined) patch.entryNotes = entryNotes;
  const receptionPhone = formString(formData, "receptionPhone");
  if (receptionPhone !== undefined) patch.receptionPhone = receptionPhone;
  const emergencyContact = formString(formData, "emergencyContact");
  if (emergencyContact !== undefined) patch.emergencyContact = emergencyContact;
  const evacuationGuidance = formString(formData, "evacuationGuidance");
  if (evacuationGuidance !== undefined) {
    patch.evacuationGuidance = evacuationGuidance;
  }

  if (Object.keys(patch).length === 0) {
    return { error: "Nothing to save." };
  }

  updateHostelProfile(hostelId, patch);

  revalidateGuestAndStaff();
  return { success: "Hostel profile saved." };
}

export async function startBlankHostelSetup(
  _prev: StaffFormState,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };
  applyBlankHostelTemplate(hostelId);
  revalidateGuestAndStaff();
  return {
    success:
      "Blank profile loaded — fill in your hostel details. Demo login codes stay the same.",
  };
}

export async function restoreGardenHostelSetup(
  _prev: StaffFormState,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };
  resetHostelToSeed(hostelId);
  revalidateGuestAndStaff();
  return { success: "Restored The Garden Hostel demo profile." };
}

export async function createStaffAnnouncement(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const title = String(formData.get("title") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();
  if (title.length < 3 || message.length < 8) {
    return { error: "Add a clear title and message for guests." };
  }

  const infoCardId = String(formData.get("infoCardId") ?? "").trim();
  const matchedCard = infoCardId
    ? listHouseInfoCards(hostelId).find((c) => c.id === infoCardId)
    : undefined;

  publishAnnouncement({
    hostelId,
    title,
    message,
    actionLabel: matchedCard ? `${matchedCard.title} guide` : "House guide",
    actionHref: guestInfoHref(matchedCard?.id),
  });

  revalidateGuestAndStaff();
  return {
    success: matchedCard
      ? `Notice published — opens the ${matchedCard.title} Info card.`
      : "Announcement published to the guest house.",
  };
}

const ICON_IDS = new Set<HouseInfoIconId>([
  "kitchen",
  "cinema",
  "laundry",
  "courtyard",
  "wifi",
  "luggage",
  "safety",
  "quiet",
  "bathroom",
  "general",
]);

function parseIconId(raw: FormDataEntryValue | null): HouseInfoIconId {
  const value = String(raw ?? "").trim() as HouseInfoIconId;
  return ICON_IDS.has(value) ? value : "general";
}

export async function createStaffHouseInfoCard(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (title.length < 2 || body.length < 8) {
    return { error: "Add a title and enough rules or content for guests." };
  }

  createHouseInfoCard({
    hostelId,
    title,
    body,
    iconId: parseIconId(formData.get("iconId")),
  });

  revalidateGuestAndStaff();
  return { success: "Guide card published to guest Info." };
}

export async function updateStaffHouseInfoCard(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const cardId = String(formData.get("cardId") ?? "").trim();
  const title = String(formData.get("title") ?? "").trim();
  const body = String(formData.get("body") ?? "").trim();
  if (!cardId) return { error: "Missing card." };
  if (title.length < 2 || body.length < 8) {
    return { error: "Add a title and enough rules or content for guests." };
  }

  const updated = updateHouseInfoCard(hostelId, cardId, {
    title,
    body,
    iconId: parseIconId(formData.get("iconId")),
  });
  if (!updated) return { error: "Could not update that card." };

  revalidateGuestAndStaff();
  return { success: "Guide card updated." };
}

export async function deleteStaffHouseInfoCard(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const cardId = String(formData.get("cardId") ?? "").trim();
  if (!cardId) return { error: "Missing card." };

  if (!deleteHouseInfoCard(hostelId, cardId)) {
    return { error: "Could not delete that card." };
  }

  revalidateGuestAndStaff();
  return { success: "Guide card removed." };
}

export async function moveStaffHouseInfoCard(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const cardId = String(formData.get("cardId") ?? "").trim();
  const direction = String(formData.get("direction") ?? "").trim();
  if (!cardId || (direction !== "up" && direction !== "down")) {
    return { error: "Could not reorder that card." };
  }

  if (!moveHouseInfoCard(hostelId, cardId, direction)) {
    return { error: "Card is already at the edge of the list." };
  }

  revalidateGuestAndStaff();
  return { success: "Guide order updated." };
}

export async function authoriseGuestCheckIn(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!stayId) return { error: "Missing stay." };

  const stay = checkInStay(stayId);
  if (!stay || stay.hostelId !== hostelId) {
    return { error: "Could not check in that guest." };
  }

  revalidateGuestAndStaff();
  return {
    success: "Guest checked in — House, Info, Out, and People are unlocked on their phone.",
  };
}

export async function resetPendingArrival(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!stayId) return { error: "Missing stay." };

  const later = new Date();
  later.setHours(15, 0, 0, 0);
  if (later.getTime() < Date.now()) {
    later.setDate(later.getDate() + 1);
  }

  const stay = resetStayToUpcoming(stayId, later.toISOString());
  if (!stay || stay.hostelId !== hostelId) {
    return { error: "Could not reset that stay." };
  }

  revalidateGuestAndStaff();
  return { success: "Stay reset to pending — useful for replaying the desk story." };
}

export async function createStaffHandoverNote(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const body = String(formData.get("body") ?? "").trim();
  if (body.length < 4) {
    return { error: "Write a short note the next shift will understand." };
  }

  const authorLabel = String(formData.get("authorLabel") ?? "").trim();
  const pinned = String(formData.get("pinned") ?? "") === "on";

  createHandoverNote({
    hostelId,
    body,
    authorLabel: authorLabel || "Desk",
    pinned,
  });

  revalidateGuestAndStaff();
  return { success: "Handover note added." };
}

export async function toggleStaffHandoverPin(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const noteId = String(formData.get("noteId") ?? "").trim();
  const pinned = String(formData.get("pinned") ?? "") === "1";
  if (!noteId) return { error: "Missing note." };

  const updated = setHandoverNotePinned(hostelId, noteId, pinned);
  if (!updated) return { error: "Could not update that note." };

  revalidateGuestAndStaff();
  return { success: pinned ? "Pinned for the next shift." : "Unpinned." };
}

export async function toggleStaffHandoverResolved(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const noteId = String(formData.get("noteId") ?? "").trim();
  const resolved = String(formData.get("resolved") ?? "") === "1";
  if (!noteId) return { error: "Missing note." };

  const updated = setHandoverNoteResolved(hostelId, noteId, resolved);
  if (!updated) return { error: "Could not update that note." };

  revalidateGuestAndStaff();
  return {
    success: resolved ? "Marked resolved." : "Reopened for the desk.",
  };
}
