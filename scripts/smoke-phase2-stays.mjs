/**
 * Local Phase 2 smoke: PG assign folio parity → check-in PIN → stay lookup.
 * Run: npx tsx scripts/smoke-phase2-stays.mjs
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const GARDEN = "hst_garden_mad";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  assert(process.env.DATABASE_URL, "DATABASE_URL required");

  const { createReservationPg, assignReservationBedPg, checkInReservationPg } =
    await import("../src/data/pg/reservation-store.ts");
  const { getStayPg, clearHostelStaysPg, upsertStayPg, upsertTravellerPg } =
    await import("../src/data/pg/stay-store.ts");
  const { gardenStays, gardenTravellers } = await import(
    "../src/data/demo/garden-occupancy.ts"
  );

  const freeBed = await prisma.bed.findFirst({
    where: {
      room: { hostelId: GARDEN },
      NOT: {
        id: {
          in: (
            await prisma.stay.findMany({
              where: {
                hostelId: GARDEN,
                status: { in: ["upcoming", "checked_in"] },
              },
              select: { bedId: true },
            })
          )
            .map((s) => s.bedId)
            .filter(Boolean),
        },
      },
    },
  });
  assert(freeBed, "No free bed for smoke assign");

  const arrival = new Date();
  const departure = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  const reservation = await createReservationPg({
    hostelId: GARDEN,
    guestName: "Smoke Test Guest",
    arrivalAt: arrival.toISOString(),
    departureAt: departure.toISOString(),
    roomTypeLabel: "Any bed",
    source: "manual",
    notes: "Balance due €48 · Paid €24",
    isSimulation: true,
  });

  assert(reservation.expectedBalance === 48, `expectedBalance=${reservation.expectedBalance}`);
  assert(reservation.amountPaid === 24, `amountPaid=${reservation.amountPaid}`);

  const occupied = new Set(
    (
      await prisma.stay.findMany({
        where: {
          hostelId: GARDEN,
          status: { in: ["upcoming", "checked_in"] },
          bedId: { not: null },
        },
        select: { bedId: true },
      })
    )
      .map((s) => s.bedId)
      .filter(Boolean),
  );

  const assigned = await assignReservationBedPg(
    reservation.id,
    freeBed.id,
    occupied,
  );
  assert(assigned?.reservation.stayId, "assign did not create stay");

  const stay = await getStayPg(assigned.reservation.stayId);
  assert(stay, "stay missing");
  assert(stay.totalCharge === 72, `totalCharge=${stay.totalCharge} (want 72)`);
  assert(stay.paidAmount === 24, `paidAmount=${stay.paidAmount} (want 24)`);
  assert(stay.paymentStatus === "partial", `paymentStatus=${stay.paymentStatus}`);

  const checked = await checkInReservationPg(reservation.id);
  assert(checked?.pin && /^\d{6}$/.test(checked.pin), `bad pin: ${checked?.pin}`);

  const byPin = await prisma.stay.findFirst({
    where: { hostelId: GARDEN, demoPin: checked.pin },
  });
  assert(byPin?.id === stay.id, "PIN lookup failed");

  // Garden reset slice (stays only)
  await clearHostelStaysPg(GARDEN);
  for (const t of gardenTravellers) await upsertTravellerPg(t);
  for (const s of gardenStays) await upsertStayPg(s);
  const after = await prisma.stay.count({ where: { hostelId: GARDEN } });
  assert(after === gardenStays.length, `reseed count ${after} ≠ ${gardenStays.length}`);

  // Cancel smoke reservation leftover
  await prisma.reservation.update({
    where: { id: reservation.id },
    data: { status: "cancelled" },
  });

  console.log("OK phase2 smoke:", {
    pin: checked.pin,
    totalCharge: stay.totalCharge,
    paidAmount: stay.paidAmount,
    reseededStays: after,
  });
}

main()
  .catch((err) => {
    console.error("FAIL", err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
