"use server";

import { revalidatePath } from "next/cache";
import {
  buildMockBookingFixtures,
  cancelSalesDemoReservations,
} from "@/data/demo/reservation-store";
import { resetHostelToSeed } from "@/data/demo/staff-store";
import {
  clearHostelStaysPg,
  upsertStayPg,
  upsertTravellerPg,
} from "@/data/pg/stay-store";
import { gardenStays, gardenTravellers } from "@/data/demo/garden-occupancy";
import { resetLiveDbToSeed } from "@/data/persist/live-db";
import { prisma } from "@/lib/db";
import { usePostgresArrivals, usePostgresStays } from "@/lib/flags";
import { SALES_DEMO_HOSTEL_ID } from "@/lib/sales-demo";
import {
  getStaffSession,
  type StaffFormState,
} from "@/lib/staff-actions";
import { hasStaffCapability } from "@/lib/staff-roles";
import { ReservationStatus as PgStatus } from "@prisma/client";

const GARDEN_ID = "hst_garden_mad";

async function reseedGardenReservationsPg(): Promise<void> {
  await prisma.reservation.updateMany({
    where: {
      hostelId: GARDEN_ID,
      status: { in: [PgStatus.expected, PgStatus.assigned, PgStatus.checked_in] },
    },
    data: { status: PgStatus.cancelled },
  });

  for (const fixture of buildMockBookingFixtures(GARDEN_ID)) {
    await prisma.reservation.upsert({
      where: { id: fixture.id },
      create: {
        id: fixture.id,
        hostelId: fixture.hostelId,
        guestName: fixture.guestName,
        guestCount: fixture.guestCount,
        arrivalAt: new Date(fixture.arrivalAt),
        departureAt: new Date(fixture.departureAt),
        roomTypeLabel: fixture.roomTypeLabel,
        source: fixture.source,
        externalId: fixture.externalId,
        status: "expected",
        notes: fixture.notes ?? null,
        isSimulation: Boolean(fixture.isSimulation),
      },
      update: {
        guestName: fixture.guestName,
        guestCount: fixture.guestCount,
        arrivalAt: new Date(fixture.arrivalAt),
        departureAt: new Date(fixture.departureAt),
        roomTypeLabel: fixture.roomTypeLabel,
        status: "expected",
        roomId: null,
        bedId: null,
        stayId: null,
        notes: fixture.notes ?? null,
        isSimulation: Boolean(fixture.isSimulation),
      },
    });
  }
}

async function reseedGardenStaysPg(): Promise<void> {
  await clearHostelStaysPg(GARDEN_ID);
  for (const traveller of gardenTravellers) {
    await upsertTravellerPg(traveller);
  }
  for (const stay of gardenStays) {
    await upsertStayPg(stay);
  }
}

function revalidateDemoPaths() {
  revalidatePath("/staff");
  revalidatePath("/staff/arrivals");
  revalidatePath("/staff/guests");
  revalidatePath("/staff/invite");
  revalidatePath("/staff/house");
  revalidatePath("/staff/admin");
  revalidatePath("/staff/admin/profile");
  revalidatePath("/guest");
  revalidatePath("/guest/access");
  revalidatePath("/demo");
}

/**
 * One-click cold-pitch reset for The Garden Hostel demo.
 * Owner-only. Does not replace walkthrough replay (resetSalesDemoBookings).
 */
export async function resetGardenDemo(
  _prev: StaffFormState = {},
): Promise<StaffFormState> {
  const session = await getStaffSession();
  if (!session || !hasStaffCapability(session.role, "admin")) {
    return { error: "Owner access required to reset the Garden demo." };
  }
  if (session.hostelId !== GARDEN_ID) {
    return { error: "Demo reset is only available for The Garden Hostel." };
  }

  if (usePostgresStays()) {
    await reseedGardenStaysPg();
    if (usePostgresArrivals()) {
      await reseedGardenReservationsPg();
      await cancelSalesDemoReservations(SALES_DEMO_HOSTEL_ID);
    }
    // House ops + hostel profile still live on JSON.
    resetLiveDbToSeed();
    resetHostelToSeed(GARDEN_ID);
  } else {
    resetLiveDbToSeed();
  }

  revalidateDemoPaths();
  return {
    success:
      "Garden demo reset — stays, travellers, and sample arrivals restored for a cold pitch.",
  };
}
