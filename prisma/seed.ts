import "dotenv/config";
import { hash } from "bcryptjs";
import { PrismaClient, StaffRole } from "@prisma/client";

const prisma = new PrismaClient();

const GARDEN_ID = "hst_garden_mad";
const GARDEN_CODE = "GARDEN-MAD";

async function main() {
  const ownerEmail = (
    process.env.SEED_OWNER_EMAIL ?? "owner@garden.demo"
  ).toLowerCase();
  const ownerPassword =
    process.env.SEED_OWNER_PASSWORD ?? "garden-owner-demo";
  const receptionEmail = (
    process.env.SEED_RECEPTION_EMAIL ?? "reception@garden.demo"
  ).toLowerCase();
  const hkEmail = (
    process.env.SEED_HK_EMAIL ?? "housekeeping@garden.demo"
  ).toLowerCase();

  const passwordHash = await hash(ownerPassword, 10);

  const hostel = await prisma.hostel.upsert({
    where: { id: GARDEN_ID },
    create: {
      id: GARDEN_ID,
      slug: GARDEN_ID,
      code: GARDEN_CODE,
      name: "The Garden Hostel",
      city: "Madrid",
      neighbourhood: "Malasaña",
      country: "Spain",
      address: "Calle del Espíritu Santo 18, 28004 Madrid",
      latitude: 40.4255,
      longitude: -3.7038,
      description:
        "A leafy courtyard hostel in the heart of Malasaña — social without being chaotic.",
      imageUrl:
        "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1600&q=80",
      subscriptionTier: "pro",
      houseOpsModules: {
        shiftHandover: true,
        faultTickets: true,
        bedTurns: true,
        lostFound: true,
        guestRequests: true,
        incidentReports: true,
        dailyClose: true,
        guestReportIssues: true,
        guestRequestApproval: true,
      },
    },
    update: {
      name: "The Garden Hostel",
      code: GARDEN_CODE,
      city: "Madrid",
    },
  });

  async function upsertStaff(
    email: string,
    name: string,
    role: StaffRole,
    withPassword: boolean,
  ) {
    const user = await prisma.user.upsert({
      where: { email },
      create: {
        email,
        name,
        emailVerified: new Date(),
        passwordHash: withPassword ? passwordHash : null,
      },
      update: {
        name,
        ...(withPassword ? { passwordHash } : {}),
      },
    });

    await prisma.staffMembership.upsert({
      where: {
        userId_hostelId: { userId: user.id, hostelId: hostel.id },
      },
      create: {
        userId: user.id,
        hostelId: hostel.id,
        role,
        status: "active",
      },
      update: {
        role,
        status: "active",
      },
    });

    return user;
  }

  await upsertStaff(ownerEmail, "Garden Owner", "owner", true);
  await upsertStaff(receptionEmail, "Garden Reception", "reception", true);
  await upsertStaff(hkEmail, "Garden Housekeeping", "housekeeping", true);

  // Phase 1 — rooms / beds / mock arrivals
  const { gardenBeds, gardenRooms } = await import(
    "@/data/demo/garden-occupancy"
  );
  const { buildMockBookingFixtures } = await import(
    "@/data/demo/reservation-fixtures"
  );

  for (const room of gardenRooms) {
    const capacity = gardenBeds.filter((b) => b.roomId === room.id).length;
    await prisma.room.upsert({
      where: { id: room.id },
      create: {
        id: room.id,
        hostelId: hostel.id,
        name: room.name,
        roomType: room.type,
        capacity,
      },
      update: {
        name: room.name,
        roomType: room.type,
        capacity,
      },
    });
  }

  for (const bed of gardenBeds) {
    await prisma.bed.upsert({
      where: { id: bed.id },
      create: {
        id: bed.id,
        roomId: bed.roomId,
        label: bed.label,
      },
      update: {
        label: bed.label,
        roomId: bed.roomId,
      },
    });
  }

  const openCount = await prisma.reservation.count({
    where: {
      hostelId: hostel.id,
      status: { in: ["expected", "assigned"] },
    },
  });
  if (openCount === 0) {
    for (const fixture of buildMockBookingFixtures(hostel.id)) {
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
          arrivalAt: new Date(fixture.arrivalAt),
          departureAt: new Date(fixture.departureAt),
          roomTypeLabel: fixture.roomTypeLabel,
          notes: fixture.notes ?? null,
          isSimulation: Boolean(fixture.isSimulation),
        },
      });
    }
  }

  // Phase 2 — travellers + stays (guest PIN / folio)
  const { gardenStays, gardenTravellers } = await import(
    "@/data/demo/garden-occupancy"
  );

  for (const traveller of gardenTravellers) {
    await prisma.traveller.upsert({
      where: { id: traveller.id },
      create: {
        id: traveller.id,
        firstName: traveller.firstName,
        languages: traveller.languages,
        homeCity: traveller.homeCity ?? null,
        avatarUrl: traveller.avatarUrl ?? null,
        bio: traveller.bio ?? null,
        interests: traveller.interests ?? [],
        deskNotes: traveller.deskNotes ?? null,
        tags: traveller.tags ?? [],
        blacklisted: Boolean(traveller.blacklisted),
        blacklistReason: traveller.blacklistReason ?? null,
      },
      update: {
        firstName: traveller.firstName,
        languages: traveller.languages,
        homeCity: traveller.homeCity ?? null,
        avatarUrl: traveller.avatarUrl ?? null,
        bio: traveller.bio ?? null,
        interests: traveller.interests ?? [],
        deskNotes: traveller.deskNotes ?? null,
        tags: traveller.tags ?? [],
        blacklisted: Boolean(traveller.blacklisted),
        blacklistReason: traveller.blacklistReason ?? null,
      },
    });
  }

  for (const stay of gardenStays) {
    await prisma.stay.upsert({
      where: { id: stay.id },
      create: {
        id: stay.id,
        hostelId: stay.hostelId,
        travellerId: stay.travellerId,
        roomId: stay.roomId || null,
        bedId: stay.bedId || null,
        checkIn: new Date(stay.checkIn),
        checkOut: new Date(stay.checkOut),
        status:
          stay.status === "checked-in"
            ? "checked_in"
            : stay.status === "checked-out"
              ? "checked_out"
              : "upcoming",
        hideRoomFromGuest: Boolean(stay.hideRoomFromGuest),
        demoPin: stay.demoPin,
        accessExpiresAt: new Date(stay.accessExpiresAt),
        totalCharge: stay.totalCharge ?? null,
        paidAmount: stay.paidAmount ?? null,
        paymentStatus: stay.paymentStatus ?? null,
        folioNote: stay.folioNote ?? null,
      },
      update: {
        roomId: stay.roomId || null,
        bedId: stay.bedId || null,
        checkIn: new Date(stay.checkIn),
        checkOut: new Date(stay.checkOut),
        status:
          stay.status === "checked-in"
            ? "checked_in"
            : stay.status === "checked-out"
              ? "checked_out"
              : "upcoming",
        hideRoomFromGuest: Boolean(stay.hideRoomFromGuest),
        demoPin: stay.demoPin,
        accessExpiresAt: new Date(stay.accessExpiresAt),
        totalCharge: stay.totalCharge ?? null,
        paidAmount: stay.paidAmount ?? null,
        paymentStatus: stay.paymentStatus ?? null,
        folioNote: stay.folioNote ?? null,
      },
    });
  }

  const roomCount = await prisma.room.count({ where: { hostelId: hostel.id } });
  const bedCount = await prisma.bed.count({
    where: { room: { hostelId: hostel.id } },
  });
  const resCount = await prisma.reservation.count({
    where: { hostelId: hostel.id },
  });
  const stayCount = await prisma.stay.count({ where: { hostelId: hostel.id } });

  console.log("Seeded Garden hostel + staff memberships:");
  console.log(`  hostel: ${hostel.name} (${hostel.code}) id=${hostel.id}`);
  console.log(`  owner:  ${ownerEmail} / ${ownerPassword}`);
  console.log(`  reception: ${receptionEmail} / ${ownerPassword}`);
  console.log(`  housekeeping: ${hkEmail} / ${ownerPassword}`);
  console.log(
    `  inventory: ${roomCount} rooms · ${bedCount} beds · ${resCount} reservations · ${stayCount} stays`,
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
