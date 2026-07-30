import type { Metadata } from "next";
import { EventsExperience } from "@/components/guest/EventsExperience";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { events, getStayBundle } from "@/data/demo/seed";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Events",
};

export default async function GuestEventsPage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const hostelEvents = events.filter((e) => e.hostelId === bundle.hostel.id);

  return (
    <GuestPageShell>
      <EventsExperience hostel={bundle.hostel} events={hostelEvents} />
    </GuestPageShell>
  );
}
