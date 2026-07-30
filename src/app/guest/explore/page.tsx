import type { Metadata } from "next";
import { ExploreExperience } from "@/components/guest/ExploreExperience";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getStayBundle, recommendations } from "@/data/demo/seed";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Explore",
};

export default async function GuestExplorePage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const places = recommendations.filter(
    (r) => !r.hostelId || r.hostelId === bundle.hostel.id,
  );

  return (
    <GuestPageShell layout="map">
      <ExploreExperience hostel={bundle.hostel} places={places} />
    </GuestPageShell>
  );
}
