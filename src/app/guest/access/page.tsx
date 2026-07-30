import type { Metadata } from "next";
import { GuestAccessForm } from "@/components/guest/GuestAccessForm";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Unlock stay",
};

export default async function GuestAccessPage() {
  const stayId = await getGuestStayId();
  if (stayId) {
    redirect("/guest");
  }

  return (
    <GuestPageShell showNav={false}>
      <div className="animate-fade-rise pt-4">
        <p className="type-label text-accent-primary">Chapter 01 · Unlock</p>
        <h1 className="mt-3 type-page max-w-sm">
          Open your stay with a hostel code and PIN.
        </h1>
        <p className="mt-3 max-w-sm type-body text-text-secondary">
          After this you’re in the House — room, Wi‑Fi and notices — then Out,
          People, and You.
        </p>
        <GuestAccessForm />
      </div>
    </GuestPageShell>
  );
}
