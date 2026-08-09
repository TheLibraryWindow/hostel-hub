import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DemoPayConfirmForm } from "@/components/guest/DemoPayConfirmForm";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { StatusChip } from "@/components/ui/StatusChip";
import { getStayBundle, isStayUnlocked, stayBalanceDue } from "@/data/stays";
import { getGuestStayId } from "@/lib/guest-actions";
import { isStripeConfigured } from "@/lib/payments";

export const metadata: Metadata = {
  title: "Pay balance",
};

export default async function GuestDemoPayPage({
  params,
}: {
  params: Promise<{ stayId: string }>;
}) {
  const { stayId: rawStayId } = await params;
  const stayId = decodeURIComponent(rawStayId);
  const sessionStayId = await getGuestStayId();
  if (!sessionStayId) redirect("/guest/access");
  if (sessionStayId !== stayId) redirect("/guest");

  const bundle = await getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const { stay, traveller, hostel } = bundle;
  if (!isStayUnlocked(stay)) redirect("/guest");

  const due = stayBalanceDue(stay);
  if (due <= 0) redirect("/guest?pay=already");

  // Real Stripe is handled by redirect from Pay now — this route is the offline demo.
  if (isStripeConfigured()) {
    redirect("/guest");
  }

  return (
    <GuestPageShell
      hostelId={hostel.id}
      hostelName={hostel.name}
      showNav={false}
    >
      <div className="guest-pay animate-fade-rise pt-2 max-w-md mx-auto">
        <p className="type-label text-accent-primary">Pay balance</p>
        <h1 className="mt-3 type-page">Settle your stay</h1>
        <p className="mt-3 type-body text-text-secondary">
          Hi {traveller.firstName} — this is the demo payment screen. In a live
          hostel with Stripe connected, you’d land on a card form instead.
        </p>

        <div className="guest-pay__card mt-6" role="status">
          <div className="flex flex-wrap items-center gap-2">
            <StatusChip tone="warning">Balance due</StatusChip>
            <span className="type-caption text-text-muted">{hostel.name}</span>
          </div>
          <p className="guest-pay__amount mt-3">€{due.toFixed(2)}</p>
          <p className="mt-1 type-body-sm text-text-secondary">
            {stay.folioNote?.trim() || "Outstanding stay balance"}
          </p>
        </div>

        <div className="mt-6">
          <DemoPayConfirmForm stayId={stay.id} amountDue={due} />
        </div>

        <p className="mt-6 text-center">
          <Link
            href="/guest"
            className="type-body-sm font-medium text-text-secondary underline-offset-2 hover:underline"
          >
            Back to House
          </Link>
        </p>
      </div>
    </GuestPageShell>
  );
}
