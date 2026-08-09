/**
 * Confirm Garden stay reseed path used by Admin reset.
 * Run: npx tsx scripts/smoke-garden-reset.mjs
 */
import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const GARDEN = "hst_garden_mad";

async function main() {
  const { clearHostelStaysPg, upsertStayPg, upsertTravellerPg, getStayPg } =
    await import("../src/data/pg/stay-store.ts");
  const { gardenStays, gardenTravellers } = await import(
    "../src/data/demo/garden-occupancy.ts"
  );
  const { updateStayFolioPg } = await import("../src/data/pg/stay-store.ts");

  const maya = gardenStays.find((s) => s.id === "stay_maya_garden");
  if (!maya) throw new Error("maya stay missing from seed");

  // Mutate folio then reseed
  await updateStayFolioPg(maya.id, {
    paidAmount: maya.totalCharge,
    markFullyPaid: true,
  });
  let stay = await getStayPg(maya.id);
  if (stay?.paymentStatus !== "paid") {
    throw new Error(`expected paid, got ${stay?.paymentStatus}`);
  }

  await clearHostelStaysPg(GARDEN);
  for (const t of gardenTravellers) await upsertTravellerPg(t);
  for (const s of gardenStays) await upsertStayPg(s);

  stay = await getStayPg(maya.id);
  if (!stay) throw new Error("maya missing after reseed");
  if (stay.demoPin !== "482916") throw new Error(`pin ${stay.demoPin}`);
  if (stay.paidAmount !== maya.paidAmount) {
    throw new Error(`paidAmount not restored: ${stay.paidAmount}`);
  }

  console.log("OK garden reset reseed:", {
    pin: stay.demoPin,
    paidAmount: stay.paidAmount,
    paymentStatus: stay.paymentStatus,
    stays: await prisma.stay.count({ where: { hostelId: GARDEN } }),
  });
}

main()
  .catch((e) => {
    console.error("FAIL", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
