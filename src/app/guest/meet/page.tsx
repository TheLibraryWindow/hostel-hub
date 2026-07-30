import type { Metadata } from "next";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { MeetFeedClient } from "@/components/guest/MeetFeedClient";
import { listMeetPostsForHostel } from "@/data/demo/meet-store";
import { getStayBundle, getTravellerById } from "@/data/demo/seed";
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

  const { hostel, traveller, stay } = bundle;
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
    <GuestPageShell hostelId={hostel.id}>
      <div className="guest-meet">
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
