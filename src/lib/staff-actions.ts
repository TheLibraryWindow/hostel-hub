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
  listBedTurns,
  saveDailyCloseSnapshot,
  setBedTurnStatus,
  setFaultTicketSeverity,
  setFaultTicketStatus,
  setGuestRequestStatus,
  setIncidentReportStatus,
  setLostFoundStatus,
} from "@/data/demo/house-ops-store";
import {
  checkInStay,
  checkoutStay,
  createStay,
  getTraveller,
  listPastStaysForTraveller,
  listStaysForHostel,
  resetStayToUpcoming,
  revokeStay,
  updateStayFolio,
  updateTravellerDeskProfile,
} from "@/data/stays";
import {
  assignReservationBed,
  cancelReservation,
  checkInReservation,
  createReservation,
  importCsvArrivals,
  importMockBookingArrivals,
  getReservation,
  markReservationCheckedInByStay,
} from "@/data/demo/reservation-store";
import { parseArrivalsCsv } from "@/lib/arrivals-csv";
import {
  createEvent,
  deleteEvent,
  listEventsForHostel,
  updateEvent,
} from "@/data/demo/event-store";
import {
  beds as allBeds,
  rooms as allRooms,
  verifyStaffAccess,
} from "@/data/demo/seed";
import { guestInfoHref, STAFF_SESSION_COOKIE } from "@/lib/guest";
import { resolveHouseOpsModules } from "@/lib/house-ops-modules";
import {
  normalizeWheelSlices,
  WHEEL_SLICE_MAX,
  type WheelSlice,
} from "@/lib/wheel-config";
import {
  hasStaffCapability,
  isStaffRole,
  staffHomePath,
  type StaffCapability,
  type StaffRole,
} from "@/lib/staff-roles";
import type {
  BedTurnStatus,
  EventCategory,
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

export type StaffFormState = {
  error?: string;
  success?: string;
  /** Stay PIN revealed at check-in — show big for desk handoff. */
  pin?: string;
};

export type StaffSession = {
  hostelId: string;
  role: StaffRole;
};

function encodeStaffSessionCookie(session: StaffSession): string {
  return `${session.hostelId}|${session.role}`;
}

function parseStaffSessionCookie(raw: string | undefined): StaffSession | null {
  if (!raw) return null;
  if (!raw.includes("|")) {
    return { hostelId: raw, role: "owner" };
  }
  const [hostelId, roleRaw] = raw.split("|");
  if (!hostelId || !isStaffRole(roleRaw)) return null;
  return { hostelId, role: roleRaw };
}

export async function authenticateStaff(
  _prev: StaffAccessState,
  formData: FormData,
): Promise<StaffAccessState> {
  const hostelCode = String(formData.get("hostelCode") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();

  if (!hostelCode || !pin) {
    return { error: "Enter the hostel code and staff PIN." };
  }

  const verified = verifyStaffAccess(hostelCode, pin);
  if (!verified) {
    return {
      error:
        "Those staff credentials don’t match. Use a demo hostel code and staff PIN from the README.",
    };
  }

  const jar = await cookies();
  jar.set(
    STAFF_SESSION_COOKIE,
    encodeStaffSessionCookie({
      hostelId: verified.hostel.id,
      role: verified.role,
    }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    },
  );

  redirect(staffHomePath(verified.role));
}

export async function clearStaffSession() {
  const jar = await cookies();
  jar.delete(STAFF_SESSION_COOKIE);
  try {
    const { signOut } = await import("@/auth");
    await signOut({ redirect: false });
  } catch {
    // Auth.js may throw NEXT_REDIRECT or be unavailable — cookie already cleared.
  }
  redirect("/staff/access");
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const jar = await cookies();
  const fromCookie = parseStaffSessionCookie(
    jar.get(STAFF_SESSION_COOKIE)?.value,
  );
  if (fromCookie) return fromCookie;

  // Auth.js email staff (Postgres membership) — same desk gates as PIN cookie.
  try {
    const { auth } = await import("@/auth");
    const authSession = await auth();
    const hostelId = authSession?.user?.hostelId;
    const role = authSession?.user?.role;
    if (hostelId && role && isStaffRole(role)) {
      return { hostelId, role };
    }
  } catch {
    // Auth/DB unavailable — fall through as signed out.
  }
  return null;
}

export async function getStaffHostelId(): Promise<string | null> {
  const session = await getStaffSession();
  return session?.hostelId ?? null;
}

async function requireStaffCapability(
  capability: StaffCapability,
): Promise<StaffFormState | StaffSession> {
  const session = await getStaffSession();
  if (!session) return { error: "Staff session expired." };
  if (!hasStaffCapability(session.role, capability)) {
    return {
      error: "Your staff role can’t do that. Sign in with a role that can.",
    };
  }
  return session;
}

function denied(
  result: StaffFormState | StaffSession,
): result is StaffFormState {
  return !("hostelId" in result);
}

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
  revalidatePath("/staff/arrivals");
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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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

export async function saveWheelConfig(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const countRaw = Number(formData.get("sliceCount") ?? 0);
  const count = Number.isFinite(countRaw)
    ? Math.min(WHEEL_SLICE_MAX, Math.max(0, Math.floor(countRaw)))
    : 0;

  const raw: Partial<WheelSlice>[] = [];
  for (let i = 0; i < count; i++) {
    raw.push({
      id: String(formData.get(`id_${i}`) ?? "").trim(),
      label: String(formData.get(`label_${i}`) ?? ""),
      detail: String(formData.get(`detail_${i}`) ?? ""),
      icon: String(formData.get(`icon_${i}`) ?? "gift") as WheelSlice["icon"],
      color: String(formData.get(`color_${i}`) ?? ""),
    });
  }

  const normalized = normalizeWheelSlices(raw);
  if (!normalized.ok) return { error: normalized.error };

  updateHostelProfile(hostelId, {
    wheelConfig: { slices: normalized.slices },
  });
  revalidateGuestAndStaff();
  return { success: "Reward wheel prizes saved." };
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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;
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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;
  resetHostelToSeed(hostelId);
  revalidateGuestAndStaff();
  return { success: "Restored The Garden Hostel demo profile." };
}

export async function createStaffAnnouncement(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("announcements");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("admin");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!stayId) return { error: "Missing stay." };

  const stay = await checkInStay(stayId);
  if (!stay || stay.hostelId !== hostelId) {
    return { error: "Could not check in that guest." };
  }

  await markReservationCheckedInByStay(stayId);
  revalidateGuestAndStaff();
  return {
    success: "Guest checked in — hand them this PIN.",
    pin: stay.demoPin,
  };
}

export async function resetPendingArrival(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const stayId = String(formData.get("stayId") ?? "").trim();
  if (!stayId) return { error: "Missing stay." };

  const later = new Date();
  later.setHours(15, 0, 0, 0);
  if (later.getTime() < Date.now()) {
    later.setDate(later.getDate() + 1);
  }

  const stay = await resetStayToUpcoming(stayId, later.toISOString());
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
  const gate = await requireStaffCapability("handover");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("handover");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("handover");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("faultTickets");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("faultTickets");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("faultTickets");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("bedTurns");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("bedTurns");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("lostFound");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("lostFound");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("guestRequests");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("guestRequests");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("incidentReports");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("incidentReports");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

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
  const gate = await requireStaffCapability("dailyClose");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const blocked = requireModule(
    hostelId,
    "dailyClose",
    "End-of-day close is off — enable it under Admin → House ops.",
  );
  if (blocked) return blocked;

  const snapshot = await saveDailyCloseSnapshot({
    hostelId,
    closedBy: String(formData.get("closedBy") ?? "").trim() || "Desk",
    note: String(formData.get("note") ?? "").trim() || undefined,
  });

  revalidateGuestAndStaff();
  return {
    success: `Day closed for ${snapshot.dateKey} — snapshot saved.`,
  };
}

function localDateInputToIso(dateStr: string, hour: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

export async function createStaffStay(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("invite");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const firstName = String(formData.get("firstName") ?? "").trim();
  const bedId = String(formData.get("bedId") ?? "").trim();
  const checkInDate = String(formData.get("checkInDate") ?? "").trim();
  const checkOutDate = String(formData.get("checkOutDate") ?? "").trim();

  if (firstName.length < 2) {
    return { error: "Enter the guest’s first name." };
  }

  const bed = allBeds.find((b) => b.id === bedId);
  const room = bed
    ? allRooms.find((r) => r.id === bed.roomId && r.hostelId === hostelId)
    : null;
  if (!bed || !room) {
    return { error: "Pick a free bed in this hostel." };
  }

  const hostelStays = await listStaysForHostel(hostelId);
  const occupied = hostelStays.some(
    (s) =>
      s.bedId === bedId &&
      s.status !== "checked-out" &&
      new Date(s.accessExpiresAt) > new Date(),
  );
  if (occupied) {
    return { error: "That bed already has an active stay." };
  }

  const checkIn = localDateInputToIso(checkInDate, 15);
  const checkOut = localDateInputToIso(checkOutDate, 11);
  if (!checkIn || !checkOut) {
    return { error: "Choose valid check-in and check-out dates." };
  }
  if (new Date(checkOut) <= new Date(checkIn)) {
    return { error: "Check-out must be after check-in." };
  }

  const { stay, traveller } = await createStay({
    hostelId,
    firstName,
    roomId: room.id,
    bedId: bed.id,
    checkIn,
    checkOut,
    status: "upcoming",
  });

  revalidateGuestAndStaff();
  return {
    success: `Stay issued for ${traveller.firstName} — PIN ${stay.demoPin}. Check them in on Arrivals when they arrive.`,
  };
}

export async function importStaffMockBookingArrivals(
  _prev: StaffFormState,
  _formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;

  const { added, skipped } = await importMockBookingArrivals(gate.hostelId);
  revalidateGuestAndStaff();
  if (added === 0) {
    return {
      success:
        skipped > 0
          ? "Sample Booking.com arrivals already imported (simulation)."
          : "No sample arrivals added.",
    };
  }
  return {
    success: `Imported ${added} sample Booking.com arrival${added === 1 ? "" : "s"} (simulation)${skipped > 0 ? ` · ${skipped} already present` : ""}.`,
  };
}

export async function importStaffCsvArrivals(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;

  const file = formData.get("csvFile");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a CSV file to import." };
  }
  if (file.size > 1_500_000) {
    return { error: "CSV is too large (max ~1.5MB)." };
  }

  const text = await file.text();
  const parsed = parseArrivalsCsv(text);
  if (parsed.rows.length === 0) {
    return {
      error:
        parsed.errors[0] ??
        "No valid booking rows found. Check the header names.",
    };
  }

  const { added, skipped } = await importCsvArrivals(
    gate.hostelId,
    parsed.rows,
  );
  revalidateGuestAndStaff();

  const warn =
    parsed.errors.length > 0
      ? ` · ${parsed.errors.length} row warning${parsed.errors.length === 1 ? "" : "s"}`
      : "";
  if (added === 0) {
    return {
      success:
        skipped > 0
          ? `No new bookings — ${skipped} already on Arrivals (same booking ref).${warn}`
          : `Nothing imported.${warn}`,
      error: parsed.errors.slice(0, 3).join(" "),
    };
  }
  return {
    success: `Imported ${added} booking${added === 1 ? "" : "s"} from CSV${skipped > 0 ? ` · ${skipped} skipped (duplicate ref)` : ""}.${warn}`,
  };
}

export async function createStaffReservation(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const guestName = String(formData.get("guestName") ?? "").trim();
  const roomTypeLabel = String(formData.get("roomTypeLabel") ?? "").trim();
  const arrivalDate = String(formData.get("arrivalDate") ?? "").trim();
  const departureDate = String(formData.get("departureDate") ?? "").trim();
  const guestCountRaw = Number(formData.get("guestCount") ?? 1);
  const notes = String(formData.get("notes") ?? "").trim();

  if (guestName.length < 2) {
    return { error: "Enter the guest’s first name." };
  }

  const arrivalAt = localDateInputToIso(arrivalDate, 15);
  const departureAt = localDateInputToIso(departureDate, 11);
  if (!arrivalAt || !departureAt) {
    return { error: "Choose valid arrival and departure dates." };
  }
  if (new Date(departureAt) <= new Date(arrivalAt)) {
    return { error: "Departure must be after arrival." };
  }

  const reservation = await createReservation({
    hostelId,
    guestName,
    guestCount: Number.isFinite(guestCountRaw) && guestCountRaw > 0
      ? Math.min(Math.floor(guestCountRaw), 12)
      : 1,
    arrivalAt,
    departureAt,
    roomTypeLabel: roomTypeLabel || "Any bed",
    source: "manual",
    notes: notes || undefined,
  });

  revalidateGuestAndStaff();
  return {
    success: `Booking added for ${reservation.guestName} — assign a bed on Arrivals.`,
  };
}

export async function assignStaffReservationBed(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const reservationId = String(formData.get("reservationId") ?? "").trim();
  const bedId = String(formData.get("bedId") ?? "").trim();
  const reservation = await getReservation(reservationId);
  if (!reservation || reservation.hostelId !== hostelId) {
    return { error: "Reservation not found for this hostel." };
  }
  if (reservation.status !== "expected") {
    return { error: "That booking already has a bed or isn’t assignable." };
  }

  const result = await assignReservationBed(reservationId, bedId);
  if (!result) {
    return { error: "Couldn’t assign that bed — it may already be taken." };
  }

  revalidateGuestAndStaff();
  return {
    success: `Bed assigned for ${result.reservation.guestName} — PIN issued at check-in.`,
  };
}

export async function checkInStaffReservation(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const reservationId = String(formData.get("reservationId") ?? "").trim();
  const reservation = await getReservation(reservationId);
  if (!reservation || reservation.hostelId !== hostelId) {
    return { error: "Reservation not found for this hostel." };
  }

  const updated = await checkInReservation(reservationId);
  if (!updated) {
    return { error: "Assign a bed first, then check them in." };
  }

  revalidateGuestAndStaff();
  return {
    success: `${updated.reservation.guestName} checked in — hand them this PIN.`,
    pin: updated.pin,
  };
}

export async function cancelStaffReservation(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const reservationId = String(formData.get("reservationId") ?? "").trim();
  const reservation = await getReservation(reservationId);
  if (!reservation || reservation.hostelId !== hostelId) {
    return { error: "Reservation not found for this hostel." };
  }

  await cancelReservation(reservationId);
  revalidateGuestAndStaff();
  return { success: `Cancelled booking for ${reservation.guestName}.` };
}

export async function revokeStaffStay(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const stayId = String(formData.get("stayId") ?? "").trim();
  const hostelStays = await listStaysForHostel(hostelId);
  const stay = hostelStays.find((s) => s.id === stayId);
  if (!stay) return { error: "Stay not found for this hostel." };

  await revokeStay(stayId);
  revalidateGuestAndStaff();
  return { success: "Stay revoked — guest PIN no longer works." };
}

export async function checkoutStaffStay(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const stayId = String(formData.get("stayId") ?? "").trim();
  const hostelStays = await listStaysForHostel(hostelId);
  const stay = hostelStays.find((s) => s.id === stayId);
  if (!stay) return { error: "Stay not found for this hostel." };
  if (stay.status !== "checked-in") {
    return { error: "Only checked-in guests can check out." };
  }

  const checkedOut = await checkoutStay(stayId);
  if (!checkedOut) return { error: "Could not check out that guest." };

  const hostel = getStaffHostel(hostelId);
  const modules = hostel ? resolveHouseOpsModules(hostel) : null;
  if (modules?.bedTurns) {
    const turns = await listBedTurns(hostelId);
    const hasOpenTurn = turns.some(
      (t) => t.bedId === stay.bedId && t.status !== "ready",
    );
    if (!hasOpenTurn) {
      createBedTurn({
        hostelId,
        roomId: stay.roomId,
        bedId: stay.bedId,
        reason: "departure",
        status: "dirty",
        note: "Checked out at desk — bed free for the next arrival",
      });
    }
  }

  revalidateGuestAndStaff();
  return {
    success:
      "Checked out — bed is free for Arrivals. Open House if a turn was queued.",
  };
}

export async function updateStaffGuestProfile(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("roster");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const travellerId = String(formData.get("travellerId") ?? "").trim();
  const hostelStays = await listStaysForHostel(hostelId);
  const stay = hostelStays.find((s) => s.travellerId === travellerId);
  if (!stay) return { error: "Guest not found for this hostel." };

  const deskNotes = String(formData.get("deskNotes") ?? "");
  const tagsRaw = String(formData.get("tags") ?? "");
  const tags = tagsRaw
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  const blacklisted = formData.get("blacklisted") === "on";
  const blacklistReason = String(formData.get("blacklistReason") ?? "");

  const updated = await updateTravellerDeskProfile(travellerId, {
    deskNotes,
    tags,
    blacklisted,
    blacklistReason: blacklisted ? blacklistReason : "",
  });
  if (!updated) return { error: "Could not update guest profile." };

  revalidateGuestAndStaff();
  return { success: "Guest notes saved." };
}

export async function updateStaffStayFolio(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("checkIn");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const stayId = String(formData.get("stayId") ?? "").trim();
  const hostelStays = await listStaysForHostel(hostelId);
  const stay = hostelStays.find((s) => s.id === stayId);
  if (!stay) return { error: "Stay not found for this hostel." };

  const markPaid = formData.get("markPaid") === "1";
  const comped = formData.get("comped") === "1";
  const totalRaw = String(formData.get("totalCharge") ?? "").trim();
  const paidRaw = String(formData.get("paidAmount") ?? "").trim();
  const folioNote = String(formData.get("folioNote") ?? "");

  const totalCharge = totalRaw === "" ? undefined : Number(totalRaw);
  const paidAmount = paidRaw === "" ? undefined : Number(paidRaw);
  if (
    (totalCharge !== undefined && !Number.isFinite(totalCharge)) ||
    (paidAmount !== undefined && !Number.isFinite(paidAmount))
  ) {
    return { error: "Amounts must be numbers." };
  }

  const updated = await updateStayFolio(stayId, {
    totalCharge,
    paidAmount,
    folioNote,
    markPaid,
    paymentStatus: comped ? "comped" : undefined,
  });
  if (!updated) return { error: "Could not update folio." };

  revalidateGuestAndStaff();
  return {
    success: markPaid
      ? "Marked paid — balance cleared."
      : comped
        ? "Stay comped."
        : "Folio updated.",
  };
}

/** Used by pages that need past-stay counts without exporting the store. */
export async function getStaffGuestHistory(
  hostelId: string,
  travellerId: string,
  excludeStayId?: string,
) {
  const traveller = await getTraveller(travellerId);
  if (!traveller) return null;
  const past = await listPastStaysForTraveller(
    hostelId,
    travellerId,
    excludeStayId,
  );
  return { traveller, past };
}

const EVENT_CATEGORIES: EventCategory[] = [
  "hostel",
  "nearby",
  "free",
  "food",
  "culture",
  "nightlife",
  "tours",
  "outdoors",
];

function parseEventCategories(raw: FormDataEntryValue | null): EventCategory[] {
  const value = String(raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is EventCategory =>
      EVENT_CATEGORIES.includes(s as EventCategory),
    );
  return value.length > 0 ? value : ["hostel"];
}

export async function createStaffEvent(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("announcements");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;
  const hostel = getStaffHostel(hostelId);
  if (!hostel) return { error: "Hostel not found." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "").trim();
  const endsAt = String(formData.get("endsAt") ?? "").trim();
  const price = Number(formData.get("price") ?? 0);
  const capacity = Number(formData.get("capacity") ?? 20);

  if (title.length < 2 || description.length < 8) {
    return { error: "Add a title and a short description guests will understand." };
  }
  if (!location) return { error: "Where does this meet or happen?" };
  if (!startsAt || !endsAt || Number.isNaN(Date.parse(startsAt)) || Number.isNaN(Date.parse(endsAt))) {
    return { error: "Set a valid start and end time." };
  }
  if (new Date(endsAt) <= new Date(startsAt)) {
    return { error: "End must be after start." };
  }

  createEvent({
    hostelId,
    title,
    description,
    coverImageUrl:
      String(formData.get("coverImageUrl") ?? "").trim() ||
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80",
    category: parseEventCategories(formData.get("categories")),
    startsAt: new Date(startsAt).toISOString(),
    endsAt: new Date(endsAt).toISOString(),
    price: Number.isFinite(price) ? Math.max(0, price) : 0,
    currency: "EUR",
    location,
    meetingPoint: String(formData.get("meetingPoint") ?? "").trim() || undefined,
    capacity: Number.isFinite(capacity) ? Math.max(1, Math.floor(capacity)) : 20,
    spacesRemaining: Number.isFinite(capacity)
      ? Math.max(1, Math.floor(capacity))
      : 20,
    hostName: String(formData.get("hostName") ?? "").trim() || "Reception",
    attendeePreview: [],
    latitude: hostel.latitude,
    longitude: hostel.longitude,
    featured: String(formData.get("featured") ?? "") === "1",
  });

  revalidateGuestAndStaff();
  return { success: "Event published — guests will see it on Out." };
}

export async function updateStaffEvent(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("announcements");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const eventId = String(formData.get("eventId") ?? "").trim();
  if (!eventId) return { error: "Missing event." };

  const existing = listEventsForHostel(hostelId).find((e) => e.id === eventId);
  if (!existing) return { error: "Event not found for this hostel." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const location = String(formData.get("location") ?? "").trim();
  const startsAt = String(formData.get("startsAt") ?? "").trim();
  const endsAt = String(formData.get("endsAt") ?? "").trim();

  if (title.length < 2 || description.length < 8) {
    return { error: "Add a title and a short description." };
  }

  updateEvent(eventId, {
    title,
    description,
    location,
    meetingPoint: String(formData.get("meetingPoint") ?? "").trim() || undefined,
    startsAt: startsAt ? new Date(startsAt).toISOString() : existing.startsAt,
    endsAt: endsAt ? new Date(endsAt).toISOString() : existing.endsAt,
    hostName: String(formData.get("hostName") ?? "").trim() || existing.hostName,
    featured: String(formData.get("featured") ?? "") === "1",
  });

  revalidateGuestAndStaff();
  return { success: "Event updated." };
}

export async function deleteStaffEvent(
  _prev: StaffFormState,
  formData: FormData,
): Promise<StaffFormState> {
  const gate = await requireStaffCapability("announcements");
  if (denied(gate)) return gate;
  const hostelId = gate.hostelId;

  const eventId = String(formData.get("eventId") ?? "").trim();
  const existing = listEventsForHostel(hostelId).find((e) => e.id === eventId);
  if (!existing) return { error: "Event not found for this hostel." };

  deleteEvent(eventId);
  revalidateGuestAndStaff();
  return { success: "Event removed from Out." };
}
