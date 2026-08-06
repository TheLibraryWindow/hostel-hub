"use server";

import { revalidatePath } from "next/cache";
import {
  cancelSalesDemoReservations,
  createReservation,
  findReservationByTripToken,
} from "@/data/demo/reservation-store";
import { getLiveHostel } from "@/data/demo/staff-store";
import { getLiveStay, revokeStay } from "@/data/demo/stay-store";
import { formatStayDate } from "@/lib/guest";
import {
  guestTripPath,
  makeSalesDemoExternalId,
  makeSalesDemoTripToken,
  SALES_DEMO_HOSTEL_CODE,
  SALES_DEMO_HOSTEL_ID,
} from "@/lib/sales-demo";

export type SalesBookState = {
  error?: string;
  success?: boolean;
  guestName?: string;
  guestEmail?: string;
  tripToken?: string;
  tripPath?: string;
  hostelName?: string;
  arrivalLabel?: string;
  departureLabel?: string;
  hostelCode?: string;
};

function localDateInputToIso(date: string, hour: number): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const d = new Date(`${date}T${String(hour).padStart(2, "0")}:00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function todayInput(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Owner pitch: guest books → confirmation email + pre-arrival trip link (no PIN). */
export async function bookSalesDemoStay(
  _prev: SalesBookState,
  formData: FormData,
): Promise<SalesBookState> {
  const guestName = String(formData.get("guestName") ?? "").trim() || "Alex";
  const guestEmail =
    String(formData.get("guestEmail") ?? "").trim() ||
    `${guestName.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@traveller.demo`;
  const nightsRaw = Number(formData.get("nights") ?? 2);
  const nights =
    Number.isFinite(nightsRaw) && nightsRaw > 0
      ? Math.min(Math.floor(nightsRaw), 14)
      : 2;

  const hostel = getLiveHostel(SALES_DEMO_HOSTEL_ID);
  if (!hostel) {
    return { error: "Demo hostel isn’t loaded. Restart the app and try again." };
  }

  const arrivalAt = localDateInputToIso(todayInput(0), 15);
  const departureAt = localDateInputToIso(todayInput(nights), 11);
  if (!arrivalAt || !departureAt) {
    return { error: "Couldn’t set stay dates for the demo booking." };
  }

  const tripToken = makeSalesDemoTripToken();
  const reservation = await createReservation({
    hostelId: SALES_DEMO_HOSTEL_ID,
    guestName,
    guestCount: 1,
    arrivalAt,
    departureAt,
    roomTypeLabel: "6-bed mixed dorm",
    source: "mock_booking",
    externalId: makeSalesDemoExternalId(),
    notes: "Demo booking — unlock code only after desk check-in.",
    isSimulation: true,
    tripToken,
    guestEmail,
    expectedBalance: 24,
    amountPaid: 24,
  });

  revalidatePath("/demo");
  revalidatePath("/staff/arrivals");

  return {
    success: true,
    guestName: reservation.guestName,
    guestEmail,
    tripToken,
    tripPath: guestTripPath(tripToken),
    hostelName: hostel.name,
    arrivalLabel: formatStayDate(reservation.arrivalAt),
    departureLabel: formatStayDate(reservation.departureAt),
    hostelCode: SALES_DEMO_HOSTEL_CODE,
  };
}

/** Clear prior pitch bookings so the owner can rehearse cold — one batch op. */
export async function resetSalesDemoBookings(): Promise<{
  cleared: number;
  error?: string;
}> {
  const { cleared, stayIds } = await cancelSalesDemoReservations(
    SALES_DEMO_HOSTEL_ID,
  );
  // Live path already checked-out stays in the same write; PG still needs revoke.
  for (const stayId of stayIds) {
    const stay = getLiveStay(stayId);
    if (stay && stay.status !== "checked-out") {
      revokeStay(stayId);
    }
  }
  return { cleared };
}

export async function getSalesTripBundle(token: string) {
  const reservation = await findReservationByTripToken(token);
  if (!reservation || reservation.status === "cancelled") return null;
  const hostel = getLiveHostel(reservation.hostelId);
  if (!hostel) return null;
  const stay = reservation.stayId ? getLiveStay(reservation.stayId) : null;
  return { reservation, hostel, stay };
}
