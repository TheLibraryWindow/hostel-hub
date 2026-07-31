"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { findStayByAccess, getStayBundle } from "@/data/demo/seed";
import {
  createFaultTicket,
  createGuestRequest,
} from "@/data/demo/house-ops-store";
import { getLiveHostel } from "@/data/demo/staff-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import { GUEST_SESSION_COOKIE } from "@/lib/guest";
import {
  isGuestReportingEnabled,
  isGuestRequestSubmitEnabled,
  resolveHouseOpsModules,
} from "@/lib/house-ops-modules";
import type { GuestRequestKind } from "@/lib/types";

export type GuestAccessState = {
  error?: string;
  success?: boolean;
};

export type GuestFormState = {
  error?: string;
  success?: string;
};

export async function authenticateGuest(
  _prev: GuestAccessState,
  formData: FormData,
): Promise<GuestAccessState> {
  const hostelCode = String(formData.get("hostelCode") ?? "").trim();
  const pin = String(formData.get("pin") ?? "").trim();

  if (!hostelCode || !pin) {
    return { error: "Enter your hostel code and stay PIN to continue." };
  }

  if (!/^\d{6}$/.test(pin)) {
    return { error: "Stay PINs are six digits. Check the message from reception." };
  }

  const stay = findStayByAccess(hostelCode, pin);
  if (!stay) {
    return {
      error:
        "We couldn’t find an active stay with those details. Double-check the code, or ask reception for a new invite.",
    };
  }

  const jar = await cookies();
  jar.set(GUEST_SESSION_COOKIE, stay.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(stay.accessExpiresAt),
  });

  redirect("/guest");
}

export async function clearGuestSession() {
  const jar = await cookies();
  jar.delete(GUEST_SESSION_COOKIE);
  redirect("/guest/access");
}

export async function getGuestStayId(): Promise<string | null> {
  const jar = await cookies();
  return jar.get(GUEST_SESSION_COOKIE)?.value ?? null;
}

const REQUEST_KINDS = new Set<GuestRequestKind>([
  "late-checkout",
  "room-move",
  "extra-towels",
  "other",
]);

/** Guest reports a house issue — lands in staff House fault queue. */
export async function reportGuestFault(
  _prev: GuestFormState,
  formData: FormData,
): Promise<GuestFormState> {
  const stayId = await getGuestStayId();
  if (!stayId) return { error: "Your stay session expired. Unlock again." };

  const bundle = getStayBundle(stayId);
  if (!bundle || !isStayUnlocked(bundle.stay)) {
    return { error: "Check-in with reception before reporting an issue." };
  }

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;
  const modules = resolveHouseOpsModules(hostel);
  if (!isGuestReportingEnabled(modules)) {
    return { error: "This hostel isn’t taking guest fault reports right now." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const detail = String(formData.get("detail") ?? "").trim();
  if (title.length < 3 || detail.length < 6) {
    return { error: "Add a short title and a sentence of detail." };
  }

  const location =
    String(formData.get("location") ?? "").trim() ||
    bundle.room.name ||
    "Guest room";

  createFaultTicket({
    hostelId: bundle.stay.hostelId,
    title,
    detail,
    location,
    severity: "medium",
    reportedBy: `Guest · ${bundle.traveller.firstName}`,
    stayId: bundle.stay.id,
  });

  revalidatePath("/guest");
  revalidatePath("/staff");
  revalidatePath("/staff/house");

  return { success: "Sent to reception — thanks for flagging it." };
}

/** Guest submits a request for desk Approve / Decline. */
export async function submitGuestRequest(
  _prev: GuestFormState,
  formData: FormData,
): Promise<GuestFormState> {
  const stayId = await getGuestStayId();
  if (!stayId) return { error: "Your stay session expired. Unlock again." };

  const bundle = getStayBundle(stayId);
  if (!bundle || !isStayUnlocked(bundle.stay)) {
    return { error: "Check-in with reception before sending a request." };
  }

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;
  const modules = resolveHouseOpsModules(hostel);
  if (!isGuestRequestSubmitEnabled(modules)) {
    return {
      error: "This hostel isn’t taking guest requests for approval right now.",
    };
  }

  const detail = String(formData.get("detail") ?? "").trim();
  const kindRaw = String(formData.get("kind") ?? "other").trim();
  if (detail.length < 6) {
    return { error: "Add a sentence so the desk knows what you need." };
  }
  const kind = REQUEST_KINDS.has(kindRaw as GuestRequestKind)
    ? (kindRaw as GuestRequestKind)
    : "other";

  const roomLabel =
    String(formData.get("roomLabel") ?? "").trim() ||
    (bundle.stay.hideRoomFromGuest
      ? undefined
      : `${bundle.room.name} · ${bundle.bed.label}`);

  createGuestRequest({
    hostelId: bundle.stay.hostelId,
    kind,
    guestName: bundle.traveller.firstName,
    detail,
    stayId: bundle.stay.id,
    roomLabel,
    source: "guest",
    requireApproval: true,
  });

  revalidatePath("/guest");
  revalidatePath("/staff");
  revalidatePath("/staff/house");

  return {
    success: "Sent — reception will approve or decline shortly.",
  };
}
