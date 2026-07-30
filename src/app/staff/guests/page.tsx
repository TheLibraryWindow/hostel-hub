import type { Metadata } from "next";
import {
  StaffGuestsByRoom,
  type StaffBedInventory,
  type StaffGuestRow,
} from "@/components/staff/StaffGuestsByRoom";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  beds as allBeds,
  getActiveStaysForHostel,
  getTravellerById,
  rooms as allRooms,
} from "@/data/demo/seed";
import { getStaffHostel } from "@/data/demo/staff-store";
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

  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const hostelBeds = allBeds.filter((b) => roomIds.has(b.roomId));

  const activeStays = getActiveStaysForHostel(hostel.id);
  const guests = activeStays.flatMap((stay): StaffGuestRow[] => {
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

  return (
    <StaffPageShell hostelName={hostel.name}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Guests</p>
          <h1 className="staff-page-title">In-house roster</h1>
          <p className="staff-lead">
            Foldable rooms with every bed — occupied and vacant. Photos sync from
            guest You uploads.
          </p>
        </header>
        <div className="staff-panel">
          <StaffGuestsByRoom guests={guests} beds={beds} />
        </div>
      </main>
    </StaffPageShell>
  );
}
