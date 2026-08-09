import type { Metadata } from "next";
import { GuestChapterLocked } from "@/components/guest/GuestChapterLocked";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { MeetFeedClient } from "@/components/guest/MeetFeedClient";
import { listMeetPostsForHostel } from "@/data/demo/meet-store";
import { getStayBundle, getTravellerById } from "@/data/demo/seed";
import { getLiveHostel } from "@/data/demo/staff-store";
import { isStayUnlocked } from "@/data/demo/stay-store";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "People",
};

export default async function GuestMeetPage() {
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
        <GuestChapterLocked chapter="People" />
      </GuestPageShell>
    );
  }

  const { traveller, stay } = bundle;
  const hostel = hostelLive;
  const posts = listMeetPostsForHostel(hostel.id);
  const rows = posts.flatMap((post) => {
    const author = getTravellerById(post.authorTravellerId);
    if (!author) return [];
    return [
      {
        post,
        author,
        isOwn:
          post.stayId === stay.id || post.authorTravellerId === traveller.id,
      },
    ];
  });

  return (
    <GuestPageShell
      hostelId={hostel.id}
      hostelName={hostel.name}
      stayId={stay.id}
      chapter="people"
    >
      <div className="guest-meet" data-tour="guest-meet">
        <MeetFeedClient
          hostelName={hostel.name}
          travellerId={traveller.id}
          stayId={stay.id}
          rows={rows}
        />
      </div>
    </GuestPageShell>
  );
}
