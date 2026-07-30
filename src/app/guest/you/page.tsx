import type { Metadata } from "next";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getStayBundle } from "@/data/demo/seed";
import { clearGuestSession, getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "You",
};

export default async function GuestYouPage() {
  const stayId = await getGuestStayId();
  if (!stayId) redirect("/guest/access");

  const bundle = getStayBundle(stayId);
  if (!bundle) redirect("/guest/access");

  const { traveller, hostel } = bundle;

  return (
    <GuestPageShell>
      <header className="animate-fade-rise">
        <p className="type-label text-text-muted">You</p>
        <h1 className="mt-2 type-page">{traveller.firstName}</h1>
        <p className="mt-2 type-body text-text-secondary">
          Staying at {hostel.name}. A permanent traveller profile is optional and coming next.
        </p>
      </header>

      <section className="mt-6 animate-fade-rise animate-delay-1 space-y-3">
        <div className="rounded-[var(--radius-lg)] bg-surface-elevated px-5 py-4 shadow-soft ring-1 ring-border/50">
          <h2 className="type-card">Languages</h2>
          <p className="mt-1 type-body-sm text-text-secondary">
            {traveller.languages.join(" · ")}
          </p>
        </div>
        <div className="rounded-[var(--radius-lg)] bg-surface-elevated px-5 py-4 shadow-soft ring-1 ring-border/50">
          <h2 className="type-card">Hostel assistant</h2>
          <p className="mt-1 type-body-sm text-text-secondary">
            Demonstration prompts only. Live AI will use hostel information first, and never
            send sensitive stay details unless configured.
          </p>
        </div>
        <div className="rounded-[var(--radius-lg)] bg-accent-lavender-soft px-5 py-4">
          <h2 className="type-card">Meet travellers</h2>
          <p className="mt-1 type-body-sm text-text-secondary">
            Community posts stay tied to your active stay. Room and bed numbers are never shown
            to other guests.
          </p>
        </div>
      </section>

      <form action={clearGuestSession} className="mt-8">
        <button
          type="submit"
          className="w-full rounded-full border border-border-strong px-5 py-3.5 type-body-sm font-medium text-text-secondary"
        >
          Remove stay from this device
        </button>
      </form>
    </GuestPageShell>
  );
}
