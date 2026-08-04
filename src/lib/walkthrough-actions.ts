"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  assignReservationBed,
  checkInReservation,
  getReservation,
  listFreeBedsForHostel,
  listReservationsForHostel,
} from "@/data/demo/reservation-store";
import { findStayByAccess } from "@/data/demo/seed";
import { getLiveStay } from "@/data/demo/stay-store";
import {
  bookSalesDemoStay,
  resetSalesDemoBookings,
  type SalesBookState,
} from "@/lib/sales-demo-actions";
import {
  isSalesDemoExternalId,
  SALES_DEMO_HOSTEL_CODE,
  SALES_DEMO_HOSTEL_ID,
} from "@/lib/sales-demo";
import { GUEST_SESSION_COOKIE, STAFF_SESSION_COOKIE } from "@/lib/guest";
import type { WalkthroughState } from "@/lib/demo-walkthrough";

export type WalkthroughStartResult = {
  error?: string;
  state?: WalkthroughState;
};

export type WalkthroughActionResult = {
  error?: string;
  pin?: string;
  reservationId?: string;
};

function revalidateWalkthroughPaths() {
  revalidatePath("/demo");
  revalidatePath("/staff/arrivals");
  revalidatePath("/guest");
  revalidatePath("/guest/access");
  revalidatePath("/guest/info");
  revalidatePath("/guest/out");
  revalidatePath("/guest/events");
  revalidatePath("/guest/meet");
  revalidatePath("/guest/you");
}

async function setStaffOwnerSession() {
  const jar = await cookies();
  jar.set(STAFF_SESSION_COOKIE, `${SALES_DEMO_HOSTEL_ID}|owner`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 12,
  });
}

async function clearGuestSessionQuiet() {
  const jar = await cookies();
  jar.delete(GUEST_SESSION_COOKIE);
}

/** Seed a sales booking and activate the walkthrough cookie. */
export async function startWalkthrough(): Promise<WalkthroughStartResult> {
  await resetSalesDemoBookings();
  await clearGuestSessionQuiet();
  await setStaffOwnerSession();

  const fd = new FormData();
  fd.set("guestName", "Alex");
  fd.set("guestEmail", "alex@traveller.demo");
  fd.set("nights", "2");
  const booked: SalesBookState = await bookSalesDemoStay({}, fd);
  if (!booked.success || !booked.tripToken || !booked.tripPath) {
    return { error: booked.error ?? "Couldn’t create the demo booking." };
  }

  const list = await listReservationsForHostel(SALES_DEMO_HOSTEL_ID);
  const reservation = list.find(
    (r) =>
      r.tripToken === booked.tripToken ||
      isSalesDemoExternalId(r.externalId),
  );
  if (!reservation) {
    return { error: "Demo booking was created but couldn’t be found." };
  }

  const jar = await cookies();
  jar.set("hh_walkthrough", "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 6,
  });

  revalidateWalkthroughPaths();

  return {
    state: {
      stepIndex: 0,
      tripToken: booked.tripToken,
      tripPath: booked.tripPath,
      reservationId: reservation.id,
      guestName: booked.guestName ?? reservation.guestName,
      hostelCode: booked.hostelCode ?? SALES_DEMO_HOSTEL_CODE,
      pin: "",
    },
  };
}

export async function ensureWalkthroughStaffSession(): Promise<WalkthroughActionResult> {
  await setStaffOwnerSession();
  revalidatePath("/staff/arrivals");
  return {};
}

export async function clearWalkthroughGuestSession(): Promise<WalkthroughActionResult> {
  await clearGuestSessionQuiet();
  revalidatePath("/guest/access");
  revalidatePath("/guest");
  return {};
}

export async function walkthroughAssignBed(
  reservationId: string,
): Promise<WalkthroughActionResult> {
  await setStaffOwnerSession();
  const reservation = await getReservation(reservationId);
  if (!reservation || reservation.hostelId !== SALES_DEMO_HOSTEL_ID) {
    return { error: "Demo reservation not found." };
  }
  if (reservation.status === "assigned" || reservation.status === "checked_in") {
    return { reservationId };
  }
  if (reservation.status !== "expected") {
    return { error: "That booking isn’t waiting for a bed." };
  }

  const free = await listFreeBedsForHostel(SALES_DEMO_HOSTEL_ID);
  const bed = free[0];
  if (!bed) {
    return { error: "No free beds — free a bed or reset the demo." };
  }

  const result = await assignReservationBed(reservationId, bed.bedId);
  if (!result) {
    return { error: "Couldn’t assign a bed for the walkthrough." };
  }

  revalidateWalkthroughPaths();
  return { reservationId };
}

export async function walkthroughCheckIn(
  reservationId: string,
): Promise<WalkthroughActionResult> {
  await setStaffOwnerSession();
  let reservation = await getReservation(reservationId);
  if (!reservation || reservation.hostelId !== SALES_DEMO_HOSTEL_ID) {
    return { error: "Demo reservation not found." };
  }

  if (reservation.status === "expected") {
    const assigned = await walkthroughAssignBed(reservationId);
    if (assigned.error) return assigned;
    reservation = await getReservation(reservationId);
    if (!reservation) return { error: "Demo reservation missing after assign." };
  }

  if (reservation.status === "checked_in") {
    const stay = reservation.stayId ? getLiveStay(reservation.stayId) : null;
    return {
      reservationId,
      pin: stay?.demoPin && /^\d{6}$/.test(stay.demoPin) ? stay.demoPin : "",
    };
  }

  const updated = await checkInReservation(reservationId);
  if (!updated) {
    return { error: "Assign a bed first, then check them in." };
  }

  revalidateWalkthroughPaths();
  return { reservationId, pin: updated.pin };
}

/** Sign the walkthrough guest in with the minted PIN (no redirect). */
export async function walkthroughSignInGuest(
  pin: string,
): Promise<WalkthroughActionResult> {
  const trimmed = pin.trim();
  if (!/^\d{6}$/.test(trimmed)) {
    return { error: "Stay PIN isn’t ready yet — finish the check-in step." };
  }

  const stay = findStayByAccess(SALES_DEMO_HOSTEL_CODE, trimmed);
  if (!stay) {
    return { error: "Couldn’t unlock the stay with that PIN." };
  }

  const jar = await cookies();
  jar.set(GUEST_SESSION_COOKIE, stay.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(stay.accessExpiresAt),
  });

  revalidateWalkthroughPaths();
  return { pin: trimmed };
}

export async function endWalkthrough(): Promise<void> {
  const jar = await cookies();
  jar.delete("hh_walkthrough");
  await clearGuestSessionQuiet();
  revalidatePath("/");
  revalidatePath("/demo");
}

export async function restartWalkthrough(): Promise<WalkthroughStartResult> {
  return startWalkthrough();
}
