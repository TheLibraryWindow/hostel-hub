import type { Metadata } from "next";
import { GuestChapterLocked } from "@/components/guest/GuestChapterLocked";
import { GuestOutCalendar } from "@/components/guest/GuestOutCalendar";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { listEventsForHostel } from "@/data/demo/event-store";
import { getLiveHostel } from "@/data/demo/staff-store";
import { getStayBundle, isStayUnlocked } from "@/data/stays";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Events",
};

export default async function GuestEventsPage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = await getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostel = getLiveHostel(bundle.stay.hostelId) ?? bundle.hostel;

  if (!isStayUnlocked(bundle.stay)) {
    return (
      <GuestPageShell hostelId={hostel.id} hostelName={hostel.name} showNav>
        <GuestChapterLocked chapter="Events" />
      </GuestPageShell>
    );
  }

  const events = listEventsForHostel(hostel.id);

  return (
    <GuestPageShell
      hostelId={hostel.id}
      hostelName={hostel.name}
      stayId={stayId}
      chapter="events"
    >
      <div className="guest-events animate-fade-rise" data-tour="guest-events">
        <header className="mb-5">
          <p className="type-label text-text-muted">Events</p>
          <h1 className="type-page mt-2">What’s on</h1>
          <p className="mt-2 type-body text-text-secondary max-w-prose">
            Hostel events by day — scroll to the bottom to tick off this tab.
          </p>
        </header>
        <GuestOutCalendar events={events} stayId={stayId} />
      </div>
    </GuestPageShell>
  );
}
