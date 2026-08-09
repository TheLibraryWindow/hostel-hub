import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PreArrivalTrip } from "@/components/guest/PreArrivalTrip";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getSalesTripBundle } from "@/lib/sales-demo-actions";

export const metadata: Metadata = {
  title: "Your trip",
};

export default async function GuestTripPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const bundle = await getSalesTripBundle(decodeURIComponent(token));
  if (!bundle) notFound();

  const { hostel, reservation, stay } = bundle;

  return (
    <GuestPageShell
      showNav={false}
      hostelId={hostel.id}
      hostelName={hostel.name}
    >
      <PreArrivalTrip
        hostel={hostel}
        reservation={reservation}
        stay={stay}
      />
    </GuestPageShell>
  );
}
