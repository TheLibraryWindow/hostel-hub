import type { Metadata } from "next";
import { OutExperience, type OutLayer } from "@/components/guest/OutExperience";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { events, getStayBundle, recommendations } from "@/data/demo/seed";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Out",
};

export default async function GuestOutPage({
  searchParams,
}: {
  searchParams: Promise<{ layer?: string }>;
}) {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const params = await searchParams;
  const initialLayer: OutLayer =
    params.layer === "happening" ? "happening" : "places";

  const places = recommendations.filter(
    (r) => !r.hostelId || r.hostelId === bundle.hostel.id,
  );
  const hostelEvents = events.filter((e) => e.hostelId === bundle.hostel.id);

  return (
    <GuestPageShell layout="map" hostelId={bundle.hostel.id}>
      <OutExperience
        hostel={bundle.hostel}
        places={places}
        events={hostelEvents}
        initialLayer={initialLayer}
      />
    </GuestPageShell>
  );
}
