import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { AnnouncementBanner } from "@/components/guest/AnnouncementBanner";
import { EventCard } from "@/components/guest/EventCard";
import { FeaturedExperience } from "@/components/guest/FeaturedExperience";
import { QuickAccessPanel } from "@/components/guest/QuickAccessPanel";
import { StaySummary } from "@/components/guest/StaySummary";
import { StatusChip } from "@/components/ui/StatusChip";
import { buildGuestHome } from "@/lib/guest";
import { getGuestStayId } from "@/lib/guest-actions";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Home",
};

export default async function GuestHomePage() {
  const stayId = await getGuestStayId();
  if (!stayId) {
    redirect("/guest/access");
  }

  const home = buildGuestHome(stayId);
  if (!home) {
    redirect("/guest/access");
  }

  const {
    traveller,
    hostel,
    room,
    bed,
    stay,
    announcement,
    nextEvent,
    featuredRecommendation,
    weather,
    nightsRemaining,
    greeting,
  } = home;

  return (
    <GuestPageShell>
      <header className="animate-fade-rise">
        <p className="type-label text-text-muted">HostelHub</p>
        <h1 className="mt-2 type-page">
          {greeting}, {traveller.firstName}.
        </h1>
        <p className="mt-2 max-w-sm type-body text-text-secondary">
          You’re staying at {hostel.name}, {hostel.city}.
        </p>
        <div className="mt-3">
          <StatusChip tone="info">
            {weather.temperatureC}° · {weather.condition}
            {weather.isDemo ? " · demo" : ""}
          </StatusChip>
        </div>
      </header>

      <div className="mt-6 space-y-5">
        <div className="animate-fade-rise animate-delay-1">
          <StaySummary
            hostel={hostel}
            room={room}
            bed={bed}
            stay={stay}
            nightsRemaining={nightsRemaining}
          />
        </div>

        {announcement ? (
          <div className="animate-fade-rise animate-delay-2">
            <AnnouncementBanner announcement={announcement} />
          </div>
        ) : null}

        <div className="animate-fade-rise animate-delay-2">
          <QuickAccessPanel
            wifiNetwork={hostel.wifiNetwork}
            wifiPassword={hostel.wifiPassword}
            receptionPhone={hostel.receptionPhone}
            receptionHours={hostel.receptionHours}
          />
        </div>

        {featuredRecommendation ? (
          <section className="animate-fade-rise animate-delay-3" aria-labelledby="tonight-heading">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="type-label text-text-muted">For you tonight</p>
                <h2 id="tonight-heading" className="type-section">
                  One place worth leaving the hostel for
                </h2>
              </div>
              <Link href="/guest/explore" className="type-body-sm font-medium text-accent-primary">
                See all
              </Link>
            </div>
            <FeaturedExperience place={featuredRecommendation} />
          </section>
        ) : null}

        {nextEvent ? (
          <section className="animate-fade-rise animate-delay-4" aria-labelledby="event-heading">
            <div className="mb-3 flex items-end justify-between gap-3">
              <div>
                <p className="type-label text-text-muted">Next at the hostel</p>
                <h2 id="event-heading" className="type-section">
                  Something to join
                </h2>
              </div>
              <Link href="/guest/events" className="type-body-sm font-medium text-accent-primary">
                Events
              </Link>
            </div>
            <EventCard event={nextEvent} />
          </section>
        ) : null}

        <section
          className="animate-fade-rise animate-delay-5 rounded-[var(--radius-xl)] bg-accent-sand/50 px-5 py-5"
          aria-label="Ask the hostel assistant"
        >
          <p className="type-label text-text-secondary">Hostel assistant</p>
          <h2 className="mt-2 type-card">Not sure what to do?</h2>
          <p className="mt-2 type-body-sm text-text-secondary">
            Ask about tonight, a €20 budget, rain plans, or how to reach the airport.
            Demonstration responses for now — live AI can be connected later.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["What should I do tonight?", "Cheap dinner nearby", "Airport directions"].map(
              (prompt) => (
                <Link
                  key={prompt}
                  href="/guest/you"
                  className="rounded-full border border-border bg-surface-elevated px-3.5 py-2 type-caption text-text-primary"
                >
                  {prompt}
                </Link>
              ),
            )}
          </div>
        </section>
      </div>
    </GuestPageShell>
  );
}
