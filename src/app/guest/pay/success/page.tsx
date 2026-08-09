import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getGuestStayId } from "@/lib/guest-actions";
import { finalizeStripeCheckout } from "@/lib/guest-payment-actions";

export const metadata: Metadata = {
  title: "Payment success",
};

export default async function GuestPaySuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string }>;
}) {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const { session_id: sessionId } = await searchParams;
  if (!sessionId?.trim()) {
    redirect("/guest?pay=cancelled");
  }

  const result = await finalizeStripeCheckout(sessionId.trim());
  if (result.error) {
    return (
      <GuestPageShell showNav={false} brandedAsHostel={false}>
        <div className="guest-pay animate-fade-rise pt-2 max-w-md mx-auto">
          <p className="type-label text-accent-primary">Payment</p>
          <h1 className="mt-3 type-page">Couldn’t confirm yet</h1>
          <p className="mt-3 type-body text-text-secondary">{result.error}</p>
          <p className="mt-6">
            <Link
              href="/guest"
              className="type-body-sm font-medium text-accent-primary underline-offset-2 hover:underline"
            >
              Back to House
            </Link>
          </p>
        </div>
      </GuestPageShell>
    );
  }

  redirect("/guest?pay=success");
}
