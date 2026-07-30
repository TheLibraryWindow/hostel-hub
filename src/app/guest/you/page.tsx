import type { Metadata } from "next";
import { ClearStayForm } from "@/components/guest/ClearStayForm";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { YouRewardsPanel } from "@/components/guest/HouseRewards";
import { TravellerProfile } from "@/components/guest/TravellerProfile";
import { listMeetPostsForStay } from "@/data/demo/meet-store";
import { getStayBundle, getTravellerById } from "@/data/demo/seed";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "You",
};

export default async function GuestYouPage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const { traveller, hostel, stay } = bundle;
  const ownPosts = listMeetPostsForStay(stay.id)
    .map((post) => {
      const author = getTravellerById(post.authorTravellerId);
      return author ? { post, author } : null;
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  return (
    <GuestPageShell hostelId={hostel.id}>
      <TravellerProfile
        traveller={traveller}
        hostelId={hostel.id}
        hostelName={hostel.name}
        city={hostel.city}
        checkIn={stay.checkIn}
        checkOut={stay.checkOut}
        ownPosts={ownPosts}
        badgesSlot={
          <YouRewardsPanel stayId={stay.id} hostelId={hostel.id} />
        }
      />

      <ClearStayForm stayId={stay.id} />
    </GuestPageShell>
  );
}
