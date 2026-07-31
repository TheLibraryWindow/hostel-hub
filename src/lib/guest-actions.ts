"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { findStayByAccess, getStayBundle } from "@/data/demo/seed";
import { createFaultTicket } from "@/data/demo/house-ops-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import { GUEST_SESSION_COOKIE } from "@/lib/guest";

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
