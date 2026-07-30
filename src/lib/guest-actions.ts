"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findStayByAccess } from "@/data/demo/seed";
import { GUEST_SESSION_COOKIE } from "@/lib/guest";

export type GuestAccessState = {
  error?: string;
  success?: boolean;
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
