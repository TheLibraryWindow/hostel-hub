import type { Metadata } from "next";
import {
  StaffGuestsByRoom,
  type StaffBedInventory,
  type StaffGuestRow,
} from "@/components/staff/StaffGuestsByRoom";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  beds as allBeds,
  getTravellerById,
  rooms as allRooms,
} from "@/data/demo/seed";
import { getStaffHostel } from "@/data/demo/staff-store";
import {
  getActiveStaysLive,
  getPendingStaysLive,
  listLiveStaysForHostel,
} from "@/data/demo/stay-store";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Guests in house",
};

export default async function StaffGuestsPage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));

  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const hostelBeds = allBeds.filter((b) => roomIds.has(b.roomId));

  const rosterStays = [
    ...getPendingStaysLive(hostel.id),
    ...getActiveStaysLive(hostel.id),
  ];
  // Dedupe if a stay somehow appears in both
  const seen = new Set<string>();
  const guests = rosterStays.flatMap((stay): StaffGuestRow[] => {
    if (seen.has(stay.id)) return [];
    seen.add(stay.id);
    const traveller = getTravellerById(stay.travellerId);
    const room = hostelRooms.find((r) => r.id === stay.roomId);
    const bed = hostelBeds.find((b) => b.id === stay.bedId);
    if (!traveller || !room || !bed) return [];
    return [
      {
        stayId: stay.id,
        travellerId: traveller.id,
        firstName: traveller.firstName,
        seedAvatarUrl: traveller.avatarUrl,
        roomId: room.id,
        roomName: room.name,
        bedId: bed.id,
        bedLabel: bed.label,
        checkIn: stay.checkIn,
        checkOut: stay.checkOut,
        status: stay.status,
        demoPin: stay.demoPin,
      },
    ];
  });

  const beds: StaffBedInventory[] = hostelBeds.map((bed) => {
    const room = hostelRooms.find((r) => r.id === bed.roomId)!;
    return {
      bedId: bed.id,
      bedLabel: bed.label,
      roomId: room.id,
      roomName: room.name,
    };
  });

  const riverStay = listLiveStaysForHostel(hostel.id).find(
    (s) => s.travellerId === "trv_river",
  );

  return (
    <StaffPageShell hostelName={hostel.name} showHouseNav={showHouseNav}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Staff desk · Guests</p>
          <h1 className="staff-page-title">In-house roster</h1>
          <p className="staff-lead">
            Pending arrivals need a desk Check in before House / Out / People
            unlock. Photos sync from guest You uploads.
          </p>
        </header>
        <div className="staff-panel">
          <StaffGuestsByRoom
            guests={guests}
            beds={beds}
            pendingStayId={riverStay?.id}
          />
        </div>
      </main>
    </StaffPageShell>
  );
}
