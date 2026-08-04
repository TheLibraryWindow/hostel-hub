import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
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
    <div className="demo-app-shell min-h-full">
      <DemoToolbar activeRole="guest" />
      <GuestPageShell showNav={false} hostelId={hostel.id}>
        <PreArrivalTrip
          hostel={hostel}
          reservation={reservation}
          stay={stay}
        />
      </GuestPageShell>
    </div>
  );
}
