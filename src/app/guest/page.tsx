import type { Metadata } from "next";
import { HouseRewardRail } from "@/components/guest/HouseRewards";
import { AnnouncementBanner } from "@/components/guest/AnnouncementBanner";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { GuestReportIssueForm } from "@/components/guest/GuestReportIssueForm";
import { GuestRequestForm } from "@/components/guest/GuestRequestForm";
import { HouseAsideHeader } from "@/components/guest/HouseAsideHeader";
import { HouseCheckInCard } from "@/components/guest/HouseCheckInCard";
import { NextOutCard, NextOutFallback } from "@/components/guest/NextOutCard";
import { PreCheckInTrip } from "@/components/guest/PreCheckInTrip";
import { StatusChip } from "@/components/ui/StatusChip";
import { getLiveHostel } from "@/data/demo/staff-store";
import { getStayBundle, isStayUnlocked, stayBalanceDue } from "@/data/stays";
import { formatStayDate, nightsRemaining } from "@/lib/guest";
import { buildGuestHome } from "@/lib/guest-home";
import {
  isGuestReportingEnabled,
  isGuestRequestSubmitEnabled,
  resolveHouseOpsModules,
} from "@/lib/house-ops-modules";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "House",
};

function payStatusMessage(pay?: string): string | null {
  if (pay === "success") return "Payment received — your stay balance is settled.";
  if (pay === "already") return "Nothing left to pay on this stay.";
  if (pay === "cancelled") return "Payment cancelled — you can try again anytime.";
  return null;
}

export default async function GuestHousePage({
  searchParams,
}: {
  searchParams: Promise<{ pay?: string }>;
}) {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const { pay } = await searchParams;
  const payMessage = payStatusMessage(pay);

  const bundle = await getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;
  const { stay, traveller } = bundle;
  const modules = resolveHouseOpsModules(hostel);
  const showGuestReport = isGuestReportingEnabled(modules);
  const showGuestRequest = isGuestRequestSubmitEnabled(modules);

  const home = await buildGuestHome(stayId);

  if (!isStayUnlocked(stay)) {
    return (
      <GuestPageShell hostelId={hostel.id} hostelName={hostel.name} showNav>
        <PreCheckInTrip hostel={hostel} stay={stay} traveller={traveller} />
      </GuestPageShell>
    );
  }

  if (!home) redirect("/guest/access");

  const { room, bed, announcement, nextEvent, greeting } = home;
  const nights = nightsRemaining(stay.checkOut);
  const checkoutLabel = formatStayDate(stay.checkOut);

  return (
    <GuestPageShell
      hostelId={hostel.id}
      hostelName={hostel.name}
      stayId={stay.id}
      chapter="house"
    >
      <div className="guest-house guest-house--checkin">
        <HouseAsideHeader
          hostelId={hostel.id}
          fallbackName={hostel.name}
          neighbourhood={hostel.neighbourhood}
          greeting={greeting}
          firstName={traveller.firstName}
          nights={nights}
        />

        {payMessage ? (
          <div
            className="mt-4 flex flex-wrap items-center gap-2 animate-fade-rise"
            role="status"
          >
            <StatusChip tone={pay === "cancelled" ? "warning" : "success"}>
              {pay === "cancelled" ? "Payment" : "Paid"}
            </StatusChip>
            <p className="type-body-sm text-text-secondary">{payMessage}</p>
          </div>
        ) : null}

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
            balanceDue={stayBalanceDue(stay)}
            paymentStatus={stay.paymentStatus}
            folioNote={stay.folioNote}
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

        {showGuestReport || showGuestRequest ? (
          <div className="mt-5 space-y-4">
            {showGuestReport ? (
              <GuestReportIssueForm
                roomLabel={
                  stay.hideRoomFromGuest
                    ? undefined
                    : `${room.name} · ${bed.label}`
                }
              />
            ) : null}
            {showGuestRequest ? (
              <GuestRequestForm
                roomLabel={
                  stay.hideRoomFromGuest
                    ? undefined
                    : `${room.name} · ${bed.label}`
                }
              />
            ) : null}
          </div>
        ) : null}
      </div>
    </GuestPageShell>
  );
}
