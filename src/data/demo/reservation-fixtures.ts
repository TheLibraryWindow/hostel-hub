import type { Reservation } from "@/lib/types";

const GARDEN = "hst_garden_mad";

function isoDaysFromNow(days: number, hour = 15): string {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

/** Sample Booking.com / Airbnb arrivals — Simulation only. */
export function buildMockBookingFixtures(hostelId: string): Reservation[] {
  const now = new Date().toISOString();
  return [
    {
      id: "res_mock_bk_sofia",
      hostelId,
      guestName: "Sofia",
      guestCount: 1,
      arrivalAt: isoDaysFromNow(0, 15),
      departureAt: isoDaysFromNow(3, 11),
      roomTypeLabel: "4-bed mixed dorm",
      source: "mock_booking",
      externalId: "BK-88429103",
      status: "expected",
      notes: "Late arrival after 21:00",
      createdAt: now,
      updatedAt: now,
      isSimulation: true,
    },
    {
      id: "res_mock_bk_tom_pair",
      hostelId,
      guestName: "Tom",
      guestCount: 2,
      arrivalAt: isoDaysFromNow(0, 16),
      departureAt: isoDaysFromNow(2, 11),
      roomTypeLabel: "Private twin",
      source: "mock_booking",
      externalId: "BK-88429177",
      status: "expected",
      createdAt: now,
      updatedAt: now,
      isSimulation: true,
    },
    {
      id: "res_mock_ab_yuki",
      hostelId,
      guestName: "Yuki",
      guestCount: 1,
      arrivalAt: isoDaysFromNow(1, 15),
      departureAt: isoDaysFromNow(4, 11),
      roomTypeLabel: "6-bed mixed dorm",
      source: "mock_airbnb",
      externalId: "ABB-HM4K2P",
      status: "expected",
      createdAt: now,
      updatedAt: now,
      isSimulation: true,
    },
  ];
}

export function seedGardenReservationFixtures(
  reservations: Reservation[],
): Reservation[] {
  if (reservations.some((r) => r.hostelId === GARDEN)) {
    return reservations;
  }
  return [...buildMockBookingFixtures(GARDEN), ...reservations];
}
