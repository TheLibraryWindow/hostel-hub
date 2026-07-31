import type { Metadata } from "next";
import { HouseRewardRail } from "@/components/guest/HouseRewards";
import { AnnouncementBanner } from "@/components/guest/AnnouncementBanner";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { GuestReportIssueForm } from "@/components/guest/GuestReportIssueForm";
import { HouseAsideHeader } from "@/components/guest/HouseAsideHeader";
import { HouseCheckInCard } from "@/components/guest/HouseCheckInCard";
import { NextOutCard, NextOutFallback } from "@/components/guest/NextOutCard";
import { PreCheckInTrip } from "@/components/guest/PreCheckInTrip";
import { getStayBundle } from "@/data/demo/seed";
import { getLiveHostel } from "@/data/demo/staff-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import { buildGuestHome, formatStayDate, nightsRemaining } from "@/lib/guest";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "House",
};

export default async function GuestHousePage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;
  const { stay, traveller } = bundle;

  if (!isStayUnlocked(stay)) {
    return (
      <GuestPageShell hostelId={hostel.id} showNav>
        <PreCheckInTrip hostel={hostel} stay={stay} traveller={traveller} />
      </GuestPageShell>
    );
  }

  const home = buildGuestHome(stayId);
  if (!home) redirect("/guest/access");

  const { room, bed, announcement, nextEvent, greeting } = home;
  const nights = nightsRemaining(stay.checkOut);
  const checkoutLabel = formatStayDate(stay.checkOut);

  return (
    <GuestPageShell hostelId={hostel.id}>
      <div className="guest-house guest-house--checkin">
        <HouseAsideHeader
          hostelId={hostel.id}
          fallbackName={hostel.name}
          neighbourhood={hostel.neighbourhood}
          greeting={greeting}
          firstName={traveller.firstName}
          nights={nights}
        />

        <div className="mt-5">
          <HouseCheckInCard
            stayId={stay.id}
            roomLabel={room.name}
            bedLabel={bed.label}
            roomHidden={Boolean(stay.hideRoomFromGuest)}
            nights={nights}
            checkOutLabel={checkoutLabel}
            checkoutTime={hostel.checkoutTime}
            wifiNetwork={hostel.wifiNetwork}
            wifiPassword={hostel.wifiPassword}
            entryMethod={hostel.entryMethod}
            buildingDoorCode={hostel.buildingDoorCode}
            roomDoorCode={hostel.roomDoorCode}
            keyInstructions={hostel.keyInstructions}
            entryNotes={hostel.entryNotes}
            receptionPhone={hostel.receptionPhone}
            receptionHours={hostel.receptionHours}
            emergencyContact={hostel.emergencyContact}
            evacuationGuidance={hostel.evacuationGuidance}
          />
        </div>

        {announcement ? (
          <div className="mt-5 animate-fade-rise animate-delay-1">
            <AnnouncementBanner announcement={announcement} />
          </div>
        ) : null}

        <div className="mt-5 animate-fade-rise animate-delay-2">
          {nextEvent ? <NextOutCard event={nextEvent} /> : <NextOutFallback />}
        </div>

        <HouseRewardRail stayId={stay.id} hostelId={hostel.id} />

        <div className="mt-5">
          <GuestReportIssueForm
            roomLabel={
              stay.hideRoomFromGuest ? undefined : `${room.name} · ${bed.label}`
            }
          />
        </div>
      </div>
    </GuestPageShell>
  );
}
