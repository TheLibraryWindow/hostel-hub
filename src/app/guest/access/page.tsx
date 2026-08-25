import type { Metadata } from "next";
import { GuestAccessForm } from "@/components/guest/GuestAccessForm";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getStayBundle } from "@/data/stays";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Unlock stay",
};

export default async function GuestAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; pin?: string; hostel?: string }>;
}) {
  const stayId = await getGuestStayId();
  if (stayId) {
    const bundle = await getStayBundle(stayId);
    if (bundle) redirect("/guest");
  }

  const params = await searchParams;
  const initialHostelCode = params.code ?? params.hostel;
  const initialPin = params.pin;

  return (
    <GuestPageShell showNav={false} brandedAsHostel={false} layout="gate">
      <div className="guest-access mx-auto w-full max-w-md animate-fade-rise">
        <p className="type-label text-accent-primary">Guest access</p>
        <h1 className="mt-3 type-page">Unlock your stay</h1>
        <p className="mt-3 type-body text-text-secondary">
          Hostel code and stay PIN — no account. Wi‑Fi, room notes, and what&apos;s
          on around the house open in seconds.
        </p>
        <GuestAccessForm
          initialHostelCode={initialHostelCode}
          initialPin={initialPin}
        />
      </div>
    </GuestPageShell>
  );
}
