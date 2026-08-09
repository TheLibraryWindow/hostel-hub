import type { Metadata } from "next";
import { GuestChapterLocked } from "@/components/guest/GuestChapterLocked";
import { OutExperience, type OutLayer } from "@/components/guest/OutExperience";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getStayBundle, recommendations } from "@/data/demo/seed";
import { listEventsForHostel } from "@/data/demo/event-store";
import { getLiveHostel } from "@/data/demo/staff-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Out",
};

function parseLayer(raw: string | undefined): OutLayer {
  if (raw === "places") return "places";
  if (raw === "deals") return "deals";
  return "happening";
}

export default async function GuestOutPage({
  searchParams,
}: {
  searchParams: Promise<{
    layer?: string;
    view?: string;
    event?: string;
    place?: string;
  }>;
}) {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;

  if (!isStayUnlocked(bundle.stay)) {
    return (
      <GuestPageShell hostelId={hostel.id} hostelName={hostel.name} showNav>
        <GuestChapterLocked chapter="Out" />
      </GuestPageShell>
    );
  }

  const params = await searchParams;
  if (params.layer === "events" || params.layer === "calendar") {
    redirect("/guest/events");
  }
  const initialLayer = parseLayer(params.layer);
  const initialView = params.view === "list" ? "list" : "map";

  const places = recommendations.filter(
    (r) => !r.hostelId || r.hostelId === hostel.id,
  );
  const hostelEvents = listEventsForHostel(hostel.id);

  const initialEventId =
    params.event && hostelEvents.some((e) => e.id === params.event)
      ? params.event
      : undefined;
  const initialPlaceId =
    params.place && places.some((p) => p.id === params.place)
      ? params.place
      : undefined;

  return (
    <GuestPageShell
      layout="map"
      hostelId={hostel.id}
      hostelName={hostel.name}
      stayId={stayId}
      chapter="out"
    >
      <div data-tour="guest-out" className="h-full min-h-0">
        <OutExperience
          hostel={hostel}
          places={places}
          events={hostelEvents}
          initialLayer={initialLayer}
          initialView={initialView}
          initialEventId={initialEventId}
          initialPlaceId={initialPlaceId}
        />
      </div>
    </GuestPageShell>
  );
}
