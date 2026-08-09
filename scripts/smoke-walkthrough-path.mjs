/**
 * Exercise sales-demo book → assign → check-in → PIN unlock against DATABASE_URL.
 * Run: npx tsx scripts/smoke-walkthrough-path.mjs
 */
import "dotenv/config";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  assert(process.env.DATABASE_URL, "DATABASE_URL required");

  const { PrismaClient } = await import("@prisma/client");
  const prisma = new PrismaClient();
  const GARDEN = "hst_garden_mad";

  try {
    const {
      assignReservationBed,
      cancelSalesDemoReservations,
      checkInReservation,
      createReservation,
      listFreeBedsForHostel,
      listReservationsForHostel,
    } = await import("../src/data/demo/reservation-store.ts");
    const { findStayByHostelCodeAndPin, getStayBundle, revokeStay } =
      await import("../src/data/stays.ts");
    const {
      isSalesDemoExternalId,
      makeSalesDemoExternalId,
      makeSalesDemoTripToken,
    } = await import("../src/lib/sales-demo.ts");

    const prior = await cancelSalesDemoReservations(GARDEN);
    for (const stayId of prior.stayIds) {
      await revokeStay(stayId);
    }

    const tripToken = makeSalesDemoTripToken();
    const arrival = new Date();
    const departure = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
    const reservation = await createReservation({
      hostelId: GARDEN,
      guestName: "Alex",
      guestCount: 1,
      arrivalAt: arrival.toISOString(),
      departureAt: departure.toISOString(),
      roomTypeLabel: "6-bed mixed dorm",
      source: "mock_booking",
      externalId: makeSalesDemoExternalId(),
      notes: "Demo booking — unlock code only after desk check-in.",
      isSimulation: true,
      tripToken,
      guestEmail: "alex@traveller.demo",
      expectedBalance: 24,
      amountPaid: 24,
    });
    assert(reservation.status === "expected", "expected status");
    assert(isSalesDemoExternalId(reservation.externalId), "external id");

    const free = await listFreeBedsForHostel(GARDEN);
    assert(free.length > 0, "no free beds for smoke");
    const assigned = await assignReservationBed(reservation.id, free[0].bedId);
    assert(assigned?.reservation.stayId, "assign failed");

    const stillThere = (await listReservationsForHostel(GARDEN)).find(
      (r) => r.id === reservation.id,
    );
    assert(
      stillThere && stillThere.status !== "cancelled",
      "assign wiped reservation",
    );

    const checked = await checkInReservation(reservation.id);
    assert(
      checked?.pin && /^\d{6}$/.test(checked.pin),
      `bad pin ${checked?.pin}`,
    );

    const stay = await findStayByHostelCodeAndPin("GARDEN-MAD", checked.pin);
    assert(stay, "PIN unlock hostel-code path failed");
    const bundle = await getStayBundle(stay.id);
    assert(bundle?.hostel?.code === "GARDEN-MAD", "getStayBundle failed");

    const cleanup = await cancelSalesDemoReservations(GARDEN);
    for (const stayId of cleanup.stayIds) {
      await revokeStay(stayId);
    }

    console.log("OK walkthrough path:", {
      pin: checked.pin,
      stayId: stay.id,
      freeBedsBefore: free.length,
    });
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("FAIL", err);
  process.exitCode = 1;
});
