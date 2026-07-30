import type { Metadata } from "next";
import { GuestAccessForm } from "@/components/guest/GuestAccessForm";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Guest access",
};

export default async function GuestAccessPage() {
  const stayId = await getGuestStayId();
  if (stayId) {
    redirect("/guest");
  }

  return (
    <GuestPageShell showNav={false}>
      <div className="animate-fade-rise pt-4">
        <p className="type-label text-accent-primary">Guest access</p>
        <h1 className="mt-3 type-page max-w-sm">Open your stay with a hostel code and PIN.</h1>
        <p className="mt-3 max-w-sm type-body text-text-secondary">
          No complicated account needed. Reception will give you these details when you arrive —
          or scan the invite they send you.
        </p>
        <GuestAccessForm />
      </div>
    </GuestPageShell>
  );
}
