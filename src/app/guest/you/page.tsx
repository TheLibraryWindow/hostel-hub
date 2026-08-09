import type { Metadata } from "next";
import { ClearStayForm } from "@/components/guest/ClearStayForm";
import { GuestChapterLocked } from "@/components/guest/GuestChapterLocked";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { YouRewardsPanel } from "@/components/guest/HouseRewards";
import { TravellerProfile } from "@/components/guest/TravellerProfile";
import { listMeetPostsForStay } from "@/data/demo/meet-store";
import { getStayBundle, getTravellerById } from "@/data/demo/seed";
import { getLiveHostel } from "@/data/demo/staff-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import { getGuestStayId } from "@/lib/guest-actions";
import { resolveWheelSlices } from "@/lib/wheel-config";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "You",
};

export default async function GuestYouPage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostelLive = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;

  if (!isStayUnlocked(bundle.stay)) {
    return (
      <GuestPageShell
        hostelId={hostelLive.id}
        hostelName={hostelLive.name}
        showNav
      >
        <GuestChapterLocked chapter="You" />
        <div className="mt-8">
          <ClearStayForm stayId={bundle.stay.id} />
        </div>
      </GuestPageShell>
    );
  }

  const { traveller, stay } = bundle;
  const hostel = hostelLive;
  const ownPosts = listMeetPostsForStay(stay.id)
    .map((post) => {
      const author = getTravellerById(post.authorTravellerId);
      return author ? { post, author } : null;
    })
    .filter((row): row is NonNullable<typeof row> => row !== null);

  return (
    <GuestPageShell
      hostelId={hostel.id}
      hostelName={hostel.name}
      stayId={stay.id}
      chapter="you"
    >
      <div data-tour="guest-you">
        <TravellerProfile
          traveller={traveller}
          hostelId={hostel.id}
          hostelName={hostel.name}
          city={hostel.city}
          checkIn={stay.checkIn}
          checkOut={stay.checkOut}
          ownPosts={ownPosts}
          badgesSlot={
            <YouRewardsPanel
              stayId={stay.id}
              hostelId={hostel.id}
              slices={resolveWheelSlices(hostel)}
            />
          }
        />
      </div>

      <ClearStayForm stayId={stay.id} />
    </GuestPageShell>
  );
}
