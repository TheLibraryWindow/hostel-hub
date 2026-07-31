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
  updateHouseOpsModules,
  getStaffHostel,
} from "@/data/demo/staff-store";
import {
  createBedTurn,
  createFaultTicket,
  createGuestRequest,
  createIncidentReport,
  createLostFoundItem,
  saveDailyCloseSnapshot,
  setBedTurnStatus,
  setFaultTicketSeverity,
  setFaultTicketStatus,
  setGuestRequestStatus,
  setIncidentReportStatus,
  setLostFoundStatus,
} from "@/data/demo/house-ops-store";
import { checkInStay, resetStayToUpcoming } from "@/data/demo/stay-store";
import { verifyStaffAccess } from "@/data/demo/seed";
import { guestInfoHref, STAFF_SESSION_COOKIE } from "@/lib/guest";
import { resolveHouseOpsModules } from "@/lib/house-ops-modules";
import type {
  BedTurnStatus,
  FaultSeverity,
  FaultStatus,
  GuestRequestKind,
  GuestRequestStatus,
  HouseInfoIconId,
  HouseOpsModules,
  IncidentCategory,
  IncidentSeverity,
  IncidentStatus,
  LostFoundStatus,
} from "@/lib/types";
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
  revalidatePath("/staff/house");
  revalidatePath("/staff/admin");
  revalidatePath("/staff/admin/profile");
  revalidatePath("/staff/admin/appearance");
  revalidatePath("/staff/admin/essentials");
  revalidatePath("/staff/admin/modules");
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

function formBoolFlag(formData: FormData, key: string): boolean {
  return String(formData.get(key) ?? "") === "1";
}

export async function saveHouseOpsModules(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const patch: HouseOpsModules = {
    shiftHandover: formBoolFlag(formData, "shiftHandover"),
    faultTickets: formBoolFlag(formData, "faultTickets"),
    bedTurns: formBoolFlag(formData, "bedTurns"),
    lostFound: formBoolFlag(formData, "lostFound"),
    guestRequests: formBoolFlag(formData, "guestRequests"),
    incidentReports: formBoolFlag(formData, "incidentReports"),
    dailyClose: formBoolFlag(formData, "dailyClose"),
    guestReportIssues: formBoolFlag(formData, "guestReportIssues"),
    guestRequestApproval: formBoolFlag(formData, "guestRequestApproval"),
  };

  updateHouseOpsModules(hostelId, patch);
  revalidateGuestAndStaff();
  return { success: "House ops modules saved." };
}

function requireModule(
  hostelId: string,
  key: keyof HouseOpsModules,
  message: string,
): StaffFormState | null {
  const hostel = getStaffHostel(hostelId);
  const modules = resolveHouseOpsModules(hostel);
  if (!modules[key]) return { error: message };
  return null;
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

  const blocked = requireModule(
    hostelId,
    "shiftHandover",
    "Shift handover is off for this hostel — enable it under Admin → House ops.",
  );
  if (blocked) return blocked;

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

const FAULT_SEVERITIES = new Set<FaultSeverity>([
  "low",
  "medium",
  "high",
  "urgent",
]);
const FAULT_STATUSES = new Set<FaultStatus>(["open", "in-progress", "done"]);
const TURN_STATUSES = new Set<BedTurnStatus>(["dirty", "cleaning", "ready"]);
const LOST_FOUND_STATUSES = new Set<LostFoundStatus>([
  "found",
  "claimed",
  "disposed",
]);
const REQUEST_KINDS = new Set<GuestRequestKind>([
  "late-checkout",
  "room-move",
  "extra-towels",
  "other",
]);
const REQUEST_STATUSES = new Set<GuestRequestStatus>([
  "open",
  "approved",
  "declined",
  "done",
]);

export async function createStaffFaultTicket(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "faultTickets",
    "Fault tickets are off — enable them under Admin → House ops.",
  );
  if (blocked) return blocked;

  const title = String(formData.get("title") ?? "").trim();
  const detail = String(formData.get("detail") ?? "").trim();
  if (title.length < 3 || detail.length < 6) {
    return { error: "Add a clear title and enough detail for maintenance." };
  }

  const severityRaw = String(formData.get("severity") ?? "medium").trim();
  const severity = FAULT_SEVERITIES.has(severityRaw as FaultSeverity)
    ? (severityRaw as FaultSeverity)
    : "medium";

  createFaultTicket({
    hostelId,
    title,
    detail,
    location: String(formData.get("location") ?? "").trim(),
    severity,
    reportedBy: String(formData.get("reportedBy") ?? "").trim() || "Desk",
  });

  revalidateGuestAndStaff();
  return { success: "Fault ticket opened." };
}

export async function setStaffFaultStatus(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const ticketId = String(formData.get("ticketId") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "").trim();
  if (!ticketId || !FAULT_STATUSES.has(statusRaw as FaultStatus)) {
    return { error: "Could not update that ticket." };
  }

  const updated = setFaultTicketStatus(
    hostelId,
    ticketId,
    statusRaw as FaultStatus,
  );
  if (!updated) return { error: "Could not update that ticket." };

  revalidateGuestAndStaff();
  return {
    success:
      statusRaw === "done"
        ? "Marked done."
        : statusRaw === "in-progress"
          ? "Marked in progress."
          : "Reopened.",
  };
}

export async function setStaffFaultSeverity(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const ticketId = String(formData.get("ticketId") ?? "").trim();
  const severityRaw = String(formData.get("severity") ?? "").trim();
  if (!ticketId || !FAULT_SEVERITIES.has(severityRaw as FaultSeverity)) {
    return { error: "Could not update severity." };
  }

  const updated = setFaultTicketSeverity(
    hostelId,
    ticketId,
    severityRaw as FaultSeverity,
  );
  if (!updated) return { error: "Could not update severity." };

  revalidateGuestAndStaff();
  return { success: "Severity updated." };
}

export async function setStaffBedTurnStatus(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const turnId = String(formData.get("turnId") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "").trim();
  if (!turnId || !TURN_STATUSES.has(statusRaw as BedTurnStatus)) {
    return { error: "Could not update turn status." };
  }

  const updated = setBedTurnStatus(
    hostelId,
    turnId,
    statusRaw as BedTurnStatus,
  );
  if (!updated) return { error: "Could not update turn status." };

  revalidateGuestAndStaff();
  return {
    success:
      statusRaw === "ready"
        ? "Bed marked ready."
        : statusRaw === "cleaning"
          ? "Cleaning started."
          : "Marked dirty.",
  };
}

export async function createStaffBedTurn(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "bedTurns",
    "Bed turns are off — enable them under Admin → House ops.",
  );
  if (blocked) return blocked;

  const roomId = String(formData.get("roomId") ?? "").trim();
  const bedId = String(formData.get("bedId") ?? "").trim();
  if (!roomId || !bedId) {
    return { error: "Pick a room and bed." };
  }

  const created = createBedTurn({
    hostelId,
    roomId,
    bedId,
    note: String(formData.get("note") ?? "").trim() || undefined,
    reason: "manual",
    status: "dirty",
  });
  if (!created) return { error: "Could not create that turn." };

  revalidateGuestAndStaff();
  return { success: "Clean turn added." };
}

export async function createStaffLostFound(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "lostFound",
    "Lost & found is off — enable it under Admin → House ops.",
  );
  if (blocked) return blocked;

  const description = String(formData.get("description") ?? "").trim();
  const locationFound = String(formData.get("locationFound") ?? "").trim();
  if (description.length < 3 || locationFound.length < 2) {
    return { error: "Describe the item and where it was found." };
  }

  createLostFoundItem({
    hostelId,
    description,
    locationFound,
    loggedBy: String(formData.get("loggedBy") ?? "").trim() || "Desk",
  });

  revalidateGuestAndStaff();
  return { success: "Logged in lost & found." };
}

export async function setStaffLostFoundStatus(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const itemId = String(formData.get("itemId") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "").trim();
  if (!itemId || !LOST_FOUND_STATUSES.has(statusRaw as LostFoundStatus)) {
    return { error: "Could not update that item." };
  }

  const updated = setLostFoundStatus(
    hostelId,
    itemId,
    statusRaw as LostFoundStatus,
    String(formData.get("claimedBy") ?? "").trim() || undefined,
  );
  if (!updated) return { error: "Could not update that item." };

  revalidateGuestAndStaff();
  return {
    success:
      statusRaw === "claimed"
        ? "Marked claimed."
        : statusRaw === "disposed"
          ? "Marked disposed."
          : "Back in found.",
  };
}

export async function createStaffGuestRequest(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "guestRequests",
    "Guest requests are off — enable them under Admin → House ops.",
  );
  if (blocked) return blocked;

  const guestName = String(formData.get("guestName") ?? "").trim();
  const detail = String(formData.get("detail") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "other").trim();
  if (guestName.length < 2 || detail.length < 4) {
    return { error: "Add the guest name and what they need." };
  }
  const kind = REQUEST_KINDS.has(kindRaw as GuestRequestKind)
    ? (kindRaw as GuestRequestKind)
    : "other";

  const modules = resolveHouseOpsModules(getStaffHostel(hostelId));
  createGuestRequest({
    hostelId,
    kind,
    guestName,
    detail,
    roomLabel: String(formData.get("roomLabel") ?? "").trim() || undefined,
    source: "staff",
    requireApproval: modules.guestRequestApproval,
  });

  revalidateGuestAndStaff();
  return {
    success: modules.guestRequestApproval
      ? "Request logged — pending desk decision."
      : "Guest request added.",
  };
}

export async function setStaffGuestRequestStatus(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "guestRequests",
    "Guest requests are off — enable them under Admin → House ops.",
  );
  if (blocked) return blocked;

  const requestId = String(formData.get("requestId") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "").trim();
  if (!requestId || !REQUEST_STATUSES.has(statusRaw as GuestRequestStatus)) {
    return { error: "Could not update that request." };
  }

  const updated = setGuestRequestStatus(
    hostelId,
    requestId,
    statusRaw as GuestRequestStatus,
    "Desk",
  );
  if (!updated) return { error: "Could not update that request." };

  revalidateGuestAndStaff();
  return {
    success:
      statusRaw === "approved"
        ? "Approved."
        : statusRaw === "declined"
          ? "Declined."
          : statusRaw === "done"
            ? "Marked done."
            : "Back to pending.",
  };
}

const INCIDENT_CATEGORIES = new Set<IncidentCategory>([
  "injury",
  "theft",
  "conflict",
  "medical",
  "other",
]);
const INCIDENT_SEVERITIES = new Set<IncidentSeverity>([
  "low",
  "medium",
  "high",
  "critical",
]);
const INCIDENT_STATUSES = new Set<IncidentStatus>([
  "open",
  "reviewed",
  "closed",
]);

export async function createStaffIncidentReport(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "incidentReports",
    "Incident reports are off — enable them under Admin → House ops.",
  );
  if (blocked) return blocked;

  const summary = String(formData.get("summary") ?? "").trim();
  if (summary.length < 8) {
    return { error: "Add a clear summary of what happened." };
  }

  const categoryRaw = String(formData.get("category") ?? "other").trim();
  const category = INCIDENT_CATEGORIES.has(categoryRaw as IncidentCategory)
    ? (categoryRaw as IncidentCategory)
    : "other";
  const severityRaw = String(formData.get("severity") ?? "medium").trim();
  const severity = INCIDENT_SEVERITIES.has(severityRaw as IncidentSeverity)
    ? (severityRaw as IncidentSeverity)
    : "medium";

  createIncidentReport({
    hostelId,
    category,
    summary,
    severity,
    roomNote: String(formData.get("roomNote") ?? "").trim() || undefined,
    guestNote: String(formData.get("guestNote") ?? "").trim() || undefined,
    reportedBy: String(formData.get("reportedBy") ?? "").trim() || "Desk",
  });

  revalidateGuestAndStaff();
  return { success: "Incident logged." };
}

export async function setStaffIncidentStatus(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "incidentReports",
    "Incident reports are off — enable them under Admin → House ops.",
  );
  if (blocked) return blocked;

  const incidentId = String(formData.get("incidentId") ?? "").trim();
  const statusRaw = String(formData.get("status") ?? "").trim();
  if (!incidentId || !INCIDENT_STATUSES.has(statusRaw as IncidentStatus)) {
    return { error: "Could not update that incident." };
  }

  const updated = setIncidentReportStatus(
    hostelId,
    incidentId,
    statusRaw as IncidentStatus,
  );
  if (!updated) return { error: "Could not update that incident." };

  revalidateGuestAndStaff();
  return {
    success:
      statusRaw === "closed"
        ? "Incident closed."
        : statusRaw === "reviewed"
          ? "Marked reviewed."
          : "Reopened.",
  };
}

export async function closeStaffDay(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const hostelId = await getStaffHostelId();
  if (!hostelId) return { error: "Staff session expired." };

  const blocked = requireModule(
    hostelId,
    "dailyClose",
    "End-of-day close is off — enable it under Admin → House ops.",
  );
  if (blocked) return blocked;

  const snapshot = saveDailyCloseSnapshot({
    hostelId,
    closedBy: String(formData.get("closedBy") ?? "").trim() || "Desk",
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  revalidateGuestAndStaff();
  return {
    success: `Day closed for ${snapshot.dateKey} — snapshot saved.`,
  };
}
