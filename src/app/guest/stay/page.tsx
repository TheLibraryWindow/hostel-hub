import type { Metadata } from "next";
import { ExpandedRoomCard } from "@/components/guest/ExpandedRoomCard";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import type { StayOrbitData } from "@/components/guest/StayOrbit";
import { StatusChip } from "@/components/ui/StatusChip";
import { getStayBundle } from "@/data/demo/seed";
import { formatStayDate, mapsSearchUrl, nightsRemaining } from "@/lib/guest";
import { clearGuestSession, getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Stay",
};

export default async function GuestStayPage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const { hostel, room, bed, stay } = bundle;
  const nights = nightsRemaining(stay.checkOut);
  const checkoutLabel = formatStayDate(stay.checkOut);
  const checkInLabel = formatStayDate(stay.checkIn);

  const orbitData: StayOrbitData = {
    hostelName: hostel.name,
    city: hostel.city,
    neighbourhood: hostel.neighbourhood,
    address: hostel.address,
    mapsUrl: mapsSearchUrl(hostel.address),
    entryMethod: hostel.entryMethod,
    buildingDoorCode: hostel.buildingDoorCode,
    roomDoorCode: hostel.roomDoorCode,
    keyInstructions: hostel.keyInstructions,
    entryNotes: hostel.entryNotes,
    wifiNetwork: hostel.wifiNetwork,
    wifiPassword: hostel.wifiPassword,
    roomLabel: room.name,
    bedLabel: bed.label,
    roomHidden: Boolean(stay.hideRoomFromGuest),
    checkInLabel,
    checkOutLabel: checkoutLabel,
    checkoutTime: hostel.checkoutTime,
    nightsRemaining: nights,
    receptionHours: hostel.receptionHours,
    receptionPhone: hostel.receptionPhone,
    breakfastInfo: hostel.breakfastInfo,
    kitchenHours: hostel.kitchenHours,
    laundryInfo: hostel.laundryInfo,
    luggageStorage: hostel.luggageStorage,
    quietHours: hostel.quietHours,
    houseRules: hostel.houseRules,
    accessibilityInfo: hostel.accessibilityInfo,
    evacuationGuidance: hostel.evacuationGuidance,
    emergencyContact: hostel.emergencyContact,
  };

  return (
    <GuestPageShell>
      <header className="animate-fade-rise">
        <div className="flex flex-wrap items-center gap-2">
          <p className="type-label text-text-muted">Your stay</p>
          <StatusChip tone="success">Checked in</StatusChip>
        </div>
        <h1 className="mt-2 type-page">{hostel.name}</h1>
        <p className="mt-1 type-body-sm text-text-secondary">
          Scroll your room card. Tap a bubble to open that section.
        </p>
      </header>

      <div className="mt-5 animate-fade-rise animate-delay-1">
        <ExpandedRoomCard data={orbitData} />
      </div>

      <form action={clearGuestSession} className="mt-8 animate-fade-rise animate-delay-2">
        <button
          type="submit"
          className="w-full rounded-full border border-border-strong px-5 py-3.5 type-body-sm font-medium text-text-secondary hover:bg-surface-elevated"
        >
          Remove stay from this device
        </button>
      </form>
    </GuestPageShell>
  );
}
