import type { Metadata } from "next";
import Link from "next/link";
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
  derivePaymentStatus,
  getActiveStaysLive,
  listPastStaysForTraveller,
  stayBalanceDue,
} from "@/data/demo/stay-store";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability, staffHomePath } from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Guests in house",
};

export default async function StaffGuestsPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  if (!hasStaffCapability(session.role, "roster")) {
    redirect(staffHomePath(session.role));
  }
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));

  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const hostelBeds = allBeds.filter((b) => roomIds.has(b.roomId));

  const guests = getActiveStaysLive(hostel.id).flatMap((stay): StaffGuestRow[] => {
    const traveller = getTravellerById(stay.travellerId);
    const room = hostelRooms.find((r) => r.id === stay.roomId);
    const bed = hostelBeds.find((b) => b.id === stay.bedId);
    if (!traveller || !room || !bed) return [];
    const totalCharge = stay.totalCharge ?? 0;
    const paidAmount = stay.paidAmount ?? 0;
    const paymentStatus = derivePaymentStatus(
      totalCharge,
      paidAmount,
      stay.paymentStatus,
    );
    const past = listPastStaysForTraveller(hostel.id, traveller.id, stay.id);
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
        deskNotes: traveller.deskNotes,
        tags: traveller.tags,
        blacklisted: traveller.blacklisted,
        blacklistReason: traveller.blacklistReason,
        totalCharge,
        paidAmount,
        balanceDue: stayBalanceDue(stay),
        paymentStatus,
        folioNote: stay.folioNote,
        pastStays: past.map((p) => ({
          stayId: p.id,
          checkIn: p.checkIn,
          checkOut: p.checkOut,
          balanceDue: stayBalanceDue(p),
          paymentStatus: derivePaymentStatus(
            p.totalCharge ?? 0,
            p.paidAmount ?? 0,
            p.paymentStatus,
          ),
          folioNote: p.folioNote,
        })),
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
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Staff desk · Guests</p>
          <h1 className="staff-page-title">Who’s in the house</h1>
          <p className="staff-lead">
            Guests already checked in, by room — with money owed and their guest
            file. Check out frees the bed for the next person on{" "}
            <Link href="/staff/arrivals" className="underline">
              Arrivals
            </Link>
            . Tap a guest to open notes, past visits, and payment.
          </p>
        </header>
        <div className="staff-panel">
          <StaffGuestsByRoom guests={guests} beds={beds} />
        </div>
      </main>
    </StaffPageShell>
  );
}
