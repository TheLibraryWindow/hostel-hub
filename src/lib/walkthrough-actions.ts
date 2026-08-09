"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import {
  assignReservationBed,
  checkInReservation,
  findReservationByTripToken,
  getReservation,
  listFreeBedsForHostel,
  listReservationsForHostel,
} from "@/data/demo/reservation-store";
import {
  findStayByHostelCodeAndPin,
  getStay,
  updateStayFolio,
  updateTravellerDeskProfile,
} from "@/data/stays";
import {
  bookSalesDemoStay,
  resetSalesDemoBookings,
  type SalesBookState,
} from "@/lib/sales-demo-actions";
import {
  guestTripPath,
  isSalesDemoExternalId,
  SALES_DEMO_HOSTEL_CODE,
  SALES_DEMO_HOSTEL_ID,
} from "@/lib/sales-demo";
import { GUEST_SESSION_COOKIE, STAFF_SESSION_COOKIE } from "@/lib/guest";
import type { WalkthroughState } from "@/lib/demo-walkthrough";
import type { Reservation } from "@/lib/types";

export type WalkthroughStartResult = {
  error?: string;
  state?: WalkthroughState;
};

export type WalkthroughActionResult = {
  error?: string;
  pin?: string;
  reservationId?: string;
  /** When a stale id was repaired, callers should persist these. */
  tripToken?: string;
  tripPath?: string;
};

function isActiveWalkthroughReservation(
  reservation: Reservation | null | undefined,
): reservation is Reservation {
  return Boolean(
    reservation &&
      reservation.hostelId === SALES_DEMO_HOSTEL_ID &&
      reservation.status !== "cancelled",
  );
}

/**
 * Prefer the walkthrough state's reservationId; if it's missing, cancelled, or
 * from another hostel (stale after replay/reset), resolve the live sales-demo
 * booking by tripToken then by sales_demo_* externalId.
 */
async function resolveWalkthroughReservation(
  reservationId: string,
  tripToken?: string,
): Promise<Reservation | null> {
  const byId = await getReservation(reservationId);
  if (isActiveWalkthroughReservation(byId)) return byId;

  const token = tripToken?.trim();
  if (token) {
    const byToken = await findReservationByTripToken(token);
    if (isActiveWalkthroughReservation(byToken)) return byToken;
  }

  const list = await listReservationsForHostel(SALES_DEMO_HOSTEL_ID);
  const active = list
    .filter(
      (r) =>
        isSalesDemoExternalId(r.externalId) && r.status !== "cancelled",
    )
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  return active[0] ?? null;
}

async function pinFromStay(stayId: string | undefined): Promise<string> {
  if (!stayId) return "";
  const stay = await getStay(stayId);
  return stay?.demoPin && /^\d{6}$/.test(stay.demoPin) ? stay.demoPin : "";
}

function reservationResultFields(
  reservation: Reservation,
): Pick<WalkthroughActionResult, "reservationId" | "tripToken" | "tripPath"> {
  return {
    reservationId: reservation.id,
    ...(reservation.tripToken
      ? {
          tripToken: reservation.tripToken,
          tripPath: guestTripPath(reservation.tripToken),
        }
      : {}),
  };
}

function revalidateWalkthroughPaths() {
  // Keep this lean — revalidatePath storms were adding seconds in walkthrough steps.
  revalidatePath("/staff/arrivals");
  revalidatePath("/staff/guests");
  revalidatePath("/guest");
  revalidatePath("/guest/access");
}

/** Demo money + notes so House and Guests show a real guest file. */
async function enrichWalkthroughStay(stayId: string | undefined) {
  if (!stayId) return;
  const stay = await getStay(stayId);
  if (!stay) return;
  await updateStayFolio(stayId, {
    totalCharge: 48,
    paidAmount: 24,
    folioNote: "Deposit paid online · €24 left — pay from House",
  });
  await updateTravellerDeskProfile(stay.travellerId, {
    deskNotes: "Demo guest — friendly, first time in Madrid.",
    tags: ["demo", "returning-friendly"],
  });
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

/**
 * Mint a fresh sales-demo booking in Needs bed.
 * Used at walkthrough start and when Garden reset / stale client state wiped Alex.
 */
async function createFreshSalesDemoReservation(
  guestName = "Alex",
): Promise<
  | { reservation: Reservation; booked: SalesBookState }
  | { error: string }
> {
  await resetSalesDemoBookings();
  const fd = new FormData();
  fd.set("guestName", guestName.trim() || "Alex");
  fd.set(
    "guestEmail",
    `${(guestName.trim() || "Alex").toLowerCase().replace(/[^a-z0-9]+/g, ".")}@traveller.demo`,
  );
  fd.set("nights", "2");
  const booked: SalesBookState = await bookSalesDemoStay({}, fd);
  if (!booked.success || !booked.tripToken || !booked.tripPath) {
    return { error: booked.error ?? "Couldn’t create the demo booking." };
  }

  const list = await listReservationsForHostel(SALES_DEMO_HOSTEL_ID);
  const reservation = list.find(
    (r) =>
      r.tripToken === booked.tripToken ||
      (isSalesDemoExternalId(r.externalId) && r.status === "expected"),
  );
  if (!reservation) {
    return { error: "Demo booking was created but couldn’t be found." };
  }
  return { reservation, booked };
}

/**
 * Keep a Needs-bed sales booking alive for Arrivals spotlight steps.
 * Recreates only when missing/cancelled — never wipe an assigned/checked-in
 * booking (Back from check-in would otherwise destroy the demo stay).
 */
export async function ensureWalkthroughNeedsBedBooking(
  reservationId: string,
  tripToken?: string,
  guestName = "Alex",
): Promise<WalkthroughActionResult> {
  await setStaffOwnerSession();
  const existing = await resolveWalkthroughReservation(
    reservationId,
    tripToken,
  );
  if (existing) {
    return reservationResultFields(existing);
  }

  const created = await createFreshSalesDemoReservation(guestName);
  if ("error" in created) return { error: created.error };

  revalidateWalkthroughPaths();
  return {
    ...reservationResultFields(created.reservation),
    pin: "",
  };
}

/**
 * Trip / email beats: repair stale tripToken after Garden reset without 404.
 */
export async function ensureWalkthroughTripBooking(
  reservationId: string,
  tripToken?: string,
  guestName = "Alex",
): Promise<WalkthroughActionResult> {
  return ensureWalkthroughNeedsBedBooking(reservationId, tripToken, guestName);
}

/** Seed a sales booking and activate the walkthrough cookie. */
export async function startWalkthrough(): Promise<WalkthroughStartResult> {
  await clearGuestSessionQuiet();
  await setStaffOwnerSession();

  const created = await createFreshSalesDemoReservation("Alex");
  if ("error" in created) {
    return { error: created.error };
  }
  const { reservation, booked } = created;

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
      tripToken: booked.tripToken!,
      tripPath: booked.tripPath!,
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
  tripToken?: string,
  guestName = "Alex",
): Promise<WalkthroughActionResult> {
  await setStaffOwnerSession();
  let reservation = await resolveWalkthroughReservation(
    reservationId,
    tripToken,
  );
  if (!reservation) {
    const seeded = await ensureWalkthroughNeedsBedBooking(
      reservationId,
      tripToken,
      guestName,
    );
    if (seeded.error || !seeded.reservationId) {
      return { error: seeded.error ?? "Demo reservation not found." };
    }
    reservation = await getReservation(seeded.reservationId);
    if (!reservation) {
      return { error: "Demo reservation not found." };
    }
  }

  // Already past assign (UI or prior Next) — succeed quietly.
  if (
    reservation.status === "assigned" ||
    reservation.status === "checked_in" ||
    Boolean(reservation.bedId)
  ) {
    return reservationResultFields(reservation);
  }

  if (reservation.status !== "expected") {
    return { error: "That booking isn’t waiting for a bed." };
  }

  const free = await listFreeBedsForHostel(SALES_DEMO_HOSTEL_ID);
  let bed = free[0];
  if (!bed) {
    // Prior sales-demo stays can pin beds after a partial run — clear and retry once.
    const created = await createFreshSalesDemoReservation(guestName);
    if ("error" in created) {
      return { error: "No free beds — free a bed or reset the demo." };
    }
    reservation = created.reservation;
    bed = (await listFreeBedsForHostel(SALES_DEMO_HOSTEL_ID))[0];
    if (!bed) {
      return { error: "No free beds — free a bed or reset the demo." };
    }
  }

  const result = await assignReservationBed(reservation.id, bed.bedId);
  if (!result) {
    // Race: another path assigned while we looked — treat as success if so.
    const again = await getReservation(reservation.id);
    if (
      again &&
      (again.status === "assigned" ||
        again.status === "checked_in" ||
        Boolean(again.bedId))
    ) {
      await enrichWalkthroughStay(again.stayId);
      return reservationResultFields(again);
    }
    return { error: "Couldn’t assign a bed for the walkthrough." };
  }

  await enrichWalkthroughStay(result.reservation.stayId);
  revalidateWalkthroughPaths();
  return reservationResultFields(result.reservation);
}

export async function walkthroughCheckIn(
  reservationId: string,
  tripToken?: string,
  guestName = "Alex",
): Promise<WalkthroughActionResult> {
  await setStaffOwnerSession();
  let reservation = await resolveWalkthroughReservation(
    reservationId,
    tripToken,
  );
  if (!reservation) {
    const seeded = await ensureWalkthroughNeedsBedBooking(
      reservationId,
      tripToken,
      guestName,
    );
    if (seeded.error || !seeded.reservationId) {
      return { error: seeded.error ?? "Demo reservation not found." };
    }
    reservation = await getReservation(seeded.reservationId);
    if (!reservation) {
      return { error: "Demo reservation not found." };
    }
  }

  if (reservation.status === "checked_in") {
    await enrichWalkthroughStay(reservation.stayId);
    return {
      ...reservationResultFields(reservation),
      pin: await pinFromStay(reservation.stayId),
    };
  }

  if (reservation.status === "expected" || !reservation.bedId) {
    const assigned = await walkthroughAssignBed(
      reservation.id,
      tripToken,
      guestName,
    );
    if (assigned.error) return assigned;
    reservation =
      (await getReservation(assigned.reservationId ?? reservation.id)) ?? null;
    if (!reservation) {
      return { error: "Demo reservation missing after assign." };
    }
  }

  if (reservation.status === "checked_in") {
    await enrichWalkthroughStay(reservation.stayId);
    return {
      ...reservationResultFields(reservation),
      pin: await pinFromStay(reservation.stayId),
    };
  }

  const updated = await checkInReservation(reservation.id);
  if (!updated) {
    // Already checked in via desk UI, or stay already active.
    const again = await getReservation(reservation.id);
    if (again?.status === "checked_in") {
      await enrichWalkthroughStay(again.stayId);
      return {
        ...reservationResultFields(again),
        pin: await pinFromStay(again.stayId),
      };
    }
    return { error: "Assign a bed first, then check them in." };
  }

  await enrichWalkthroughStay(updated.reservation.stayId);
  revalidateWalkthroughPaths();
  return {
    ...reservationResultFields(updated.reservation),
    pin: updated.pin,
  };
}

/** Sign the walkthrough guest in with the minted PIN (no redirect). */
export async function walkthroughSignInGuest(
  pin: string,
): Promise<WalkthroughActionResult> {
  const trimmed = pin.trim();
  if (!/^\d{6}$/.test(trimmed)) {
    return { error: "Stay PIN isn’t ready yet — finish the check-in step." };
  }

  const stay = await findStayByHostelCodeAndPin(SALES_DEMO_HOSTEL_CODE, trimmed);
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
