import type { Metadata } from "next";
import { HouseRewardRail } from "@/components/guest/HouseRewards";
import { AnnouncementBanner } from "@/components/guest/AnnouncementBanner";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import {
  HouseAsideHeader,
  HouseStageHint,
} from "@/components/guest/HouseAsideHeader";
import { HouseStayExperience } from "@/components/guest/HouseStayExperience";
import { PreCheckInTrip } from "@/components/guest/PreCheckInTrip";
import type { HouseStayData } from "@/components/guest/stay-types";
import { getStayBundle } from "@/data/demo/seed";
import { getLiveHostel } from "@/data/demo/staff-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import {
  buildGuestHome,
  formatDayTime,
  formatStayDate,
  mapsSearchUrl,
  nightsRemaining,
} from "@/lib/guest";
import { getGuestStayId } from "@/lib/guest-actions";
import Link from "next/link";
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
  const checkInLabel = formatStayDate(stay.checkIn);

  const orbitData: HouseStayData = {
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
    <GuestPageShell hostelId={hostel.id}>
      <div className="guest-house">
        <div className="guest-house__aside">
          <HouseAsideHeader
            hostelId={hostel.id}
            fallbackName={hostel.name}
            neighbourhood={hostel.neighbourhood}
            greeting={greeting}
            firstName={traveller.firstName}
            nights={nights}
          />

          {announcement ? (
            <div className="mt-5 animate-fade-rise animate-delay-1">
              <AnnouncementBanner announcement={announcement} />
            </div>
          ) : null}

          <HouseRewardRail stayId={stay.id} hostelId={hostel.id} />

          {nextEvent ? (
            <Link
              href="/guest/out?layer=happening"
              className="mt-5 flex animate-fade-rise animate-delay-1 items-baseline justify-between gap-3 border-l-2 border-accent-secondary pl-4"
            >
              <div>
                <p className="type-label text-text-muted">Next out</p>
                <p className="mt-1 type-body-sm font-medium text-text-primary">
                  {nextEvent.title}
                </p>
                <p className="mt-0.5 type-caption">
                  {formatDayTime(nextEvent.startsAt)} · open map
                </p>
              </div>
              <span className="shrink-0 type-caption font-medium text-accent-primary">
                Out →
              </span>
            </Link>
          ) : (
            <Link
              href="/guest/out"
              className="mt-5 flex animate-fade-rise animate-delay-1 items-baseline justify-between gap-3 border-l-2 border-accent-secondary pl-4"
            >
              <div>
                <p className="type-label text-text-muted">When you&apos;re ready</p>
                <p className="mt-1 type-body-sm font-medium text-text-primary">
                  Places and happenings around the house
                </p>
              </div>
              <span className="shrink-0 type-caption font-medium text-accent-secondary">
                Out →
              </span>
            </Link>
          )}

          <nav
            className="guest-house__chapters mt-8 grid grid-cols-2 gap-3 animate-fade-rise animate-delay-3"
            aria-label="Stay chapters"
          >
            <Link
              href="/guest/meet"
              className="border border-border bg-surface-elevated/80 px-4 py-4 transition-colors hover:border-border-strong"
              style={{ borderRadius: "var(--radius-lg)" }}
            >
              <p className="type-label text-text-muted">People</p>
              <p className="mt-2 type-card">Who&apos;s around</p>
              <p className="mt-1 type-caption">Hangouts without room numbers</p>
            </Link>
            <Link
              href="/guest/you"
              className="border border-border bg-surface-elevated/80 px-4 py-4 transition-colors hover:border-border-strong"
              style={{ borderRadius: "var(--radius-lg)" }}
            >
              <p className="type-label text-text-muted">You</p>
              <p className="mt-2 type-card">Your stay profile</p>
              <p className="mt-1 type-caption">Languages, posts, passport</p>
            </Link>
          </nav>
        </div>

        <section
          className="guest-house__stage mt-6 animate-fade-rise animate-delay-2"
          aria-label="Stay essentials"
        >
          <HouseStageHint />
          <HouseStayExperience
            hostelId={hostel.id}
            stayId={stay.id}
            data={orbitData}
          />
        </section>
      </div>
    </GuestPageShell>
  );
}
