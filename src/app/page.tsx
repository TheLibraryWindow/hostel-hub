import Image from "next/image";
import Link from "next/link";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { DEMO_HOSTEL_CODE, DEMO_STAY_PIN } from "@/data/demo/credentials";
import { LANDING_PLANS } from "@/lib/plans";

const guestBeats = [
  {
    title: "Unlock in seconds",
    body: "Hostel code + stay PIN. No app store, no account for a single stay.",
  },
  {
    title: "Answers before the desk",
    body: "Wi‑Fi, room, door notes, checkout and house rules — tap to copy.",
  },
  {
    title: "What to do tonight",
    body: "Hostel events, scouted nights and nearby places on one map — Pro houses get the deals.",
  },
  {
    title: "Meet people safely",
    body: "Hangouts from guests staying now. Room and bed stay private.",
  },
] as const;

const receptionBeats = [
  {
    title: "Fewer repeat questions",
    body: "Guests open their stay on their phone instead of queuing for Wi‑Fi passwords.",
  },
  {
    title: "Issue access from reception",
    body: "Create a stay, hand over a PIN or QR, revoke when they leave.",
  },
  {
    title: "Announce once",
    body: "Kitchen closed, rooftop social, water cut — push a notice to current guests.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="demo-app-shell landing min-h-full bg-background text-text-primary">
      <DemoToolbar />

      <section className="landing-hero relative isolate overflow-hidden text-text-inverse">
        <Image
          src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=2000&q=80"
          alt="Travellers gathering in a warm hostel courtyard at golden hour"
          fill
          priority
          className="object-cover animate-hero-drift"
          sizes="100vw"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(115deg,rgba(8,36,42,0.9)_0%,rgba(8,36,42,0.58)_45%,rgba(8,36,42,0.32)_72%,rgba(15,58,66,0.5)_100%)]"
          aria-hidden
        />
        <div className="hh-grain absolute inset-0 opacity-40" aria-hidden />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
          <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-[0.18em] uppercase text-text-inverse/80">
            HostelHub
          </p>
          <nav className="flex items-center gap-1 text-sm sm:gap-2" aria-label="Primary">
            <a
              href="#pricing"
              className="hidden px-3 py-2 text-text-inverse/75 transition-colors hover:text-text-inverse sm:inline"
            >
              Pricing
            </a>
            <Link
              href="/staff/access"
              className="px-3 py-2 text-text-inverse/75 transition-colors hover:text-text-inverse"
            >
              Reception
            </Link>
            <Link
              href="/guest/access"
              className="bg-accent-primary px-4 py-2.5 font-semibold text-text-on-accent transition-colors hover:bg-accent-primary-hover"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Try guest demo
            </Link>
          </nav>
        </header>

        <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5.5rem)] w-full max-w-6xl flex-col justify-end gap-10 px-5 pb-12 pt-16 sm:px-8 sm:pb-16 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-xl">
            <p className="brand-mark animate-fade-rise text-text-inverse">
              HostelHub
            </p>
            <h1 className="mt-4 animate-fade-rise animate-delay-1 type-hero text-text-inverse">
              Everything your guests need after booking — in one place.
            </h1>
            <p className="mt-4 max-w-md animate-fade-rise animate-delay-2 type-body text-text-inverse/80">
              Give arriving travellers a digital welcome pack: Wi‑Fi, stay notes,
              events and a calm way to find each other. Reception answers fewer of
              the same questions.
            </p>
            <div className="mt-8 flex flex-wrap gap-3 animate-fade-rise animate-delay-3">
              <Link
                href="/guest/access"
                className="bg-accent-primary px-5 py-3.5 font-semibold text-text-on-accent transition-transform hover:translate-y-[-1px] hover:bg-accent-primary-hover"
                style={{ borderRadius: "var(--radius-control)" }}
              >
                Open the guest demo
              </Link>
              <Link
                href="/staff/access"
                className="border border-text-inverse/35 bg-text-inverse/10 px-5 py-3.5 font-medium text-text-inverse backdrop-blur-sm transition-colors hover:bg-text-inverse/18"
                style={{ borderRadius: "var(--radius-control)" }}
              >
                Reception desk
              </Link>
            </div>
            <p className="mt-5 animate-fade-rise animate-delay-4 type-caption text-text-inverse/65">
              Demo · code{" "}
              <strong className="text-text-inverse">{DEMO_HOSTEL_CODE}</strong>
              {" · "}PIN{" "}
              <strong className="text-text-inverse">{DEMO_STAY_PIN}</strong>
              {" · "}or tap{" "}
              <strong className="text-text-inverse">Open the demo stay</strong>
            </p>
          </div>

          <aside
            className="landing-preview animate-fade-rise animate-delay-3 w-full max-w-sm shrink-0"
            aria-label="Guest experience preview"
          >
            <p className="type-label text-accent-peach/90">Guest phone</p>
            <div className="landing-preview__frame mt-3">
              <p className="type-caption text-text-muted">House</p>
              <p className="mt-2 font-[family-name:var(--font-syne)] text-xl font-bold tracking-tight text-text-primary">
                Good afternoon, Maya.
              </p>
              <p className="mt-1 type-body-sm text-text-secondary">
                The Garden Hostel · Malasaña · 3 nights left
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                <div className="landing-preview__chip landing-preview__chip--jade">
                  <p className="type-label">Wi‑Fi</p>
                  <p className="mt-1 type-body-sm font-medium">GardenHostel-Guest</p>
                  <p className="mt-0.5 type-caption">Tap to copy</p>
                </div>
                <div className="landing-preview__chip landing-preview__chip--mist">
                  <p className="type-label">Reception</p>
                  <p className="mt-1 type-body-sm font-medium">08:00–23:00</p>
                  <p className="mt-0.5 type-caption">Call desk</p>
                </div>
              </div>
              <div className="landing-preview__event mt-3">
                <p className="type-label text-accent-peach/90">Next out</p>
                <p className="mt-1 type-body-sm font-medium text-text-inverse">
                  Hostel family dinner
                </p>
                <p className="mt-0.5 type-caption text-text-inverse/70">
                  Tonight · €12 · courtyard
                </p>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-border px-5 py-16 sm:px-8 sm:py-20">
        <div className="hh-atmosphere" aria-hidden />
        <div className="relative mx-auto max-w-6xl">
          <p className="type-label text-text-muted">For guests</p>
          <h2 className="mt-2 max-w-lg type-section">
            A welcome pack that lives on their phone — not another dashboard.
          </h2>
          <ul className="landing-beats mt-10">
            {guestBeats.map((beat, index) => (
              <li
                key={beat.title}
                className={`landing-beat animate-fade-rise${
                  index === 1
                    ? " animate-delay-1"
                    : index === 2
                      ? " animate-delay-2"
                      : index === 3
                        ? " animate-delay-3"
                        : ""
                }`}
              >
                <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-[0.14em] text-accent-primary">
                  0{index + 1}
                </p>
                <h3 className="mt-3 type-card">{beat.title}</h3>
                <p className="mt-2 type-body-sm text-text-secondary">{beat.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border bg-surface-inverse px-5 py-16 text-text-inverse sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <p className="type-label text-accent-peach/90">For reception</p>
          <h2 className="mt-2 max-w-lg type-section text-text-inverse">
            Less repetition at the desk. Clearer nights for your team.
          </h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {receptionBeats.map((beat) => (
              <li key={beat.title} className="border-t border-text-inverse/20 pt-5">
                <h3 className="type-card text-text-inverse">{beat.title}</h3>
                <p className="mt-2 type-body-sm text-text-inverse/75">{beat.body}</p>
              </li>
            ))}
          </ul>
          <Link
            href="/staff/access"
            className="mt-10 inline-flex bg-accent-primary px-5 py-3.5 font-semibold text-text-on-accent transition-colors hover:bg-accent-primary-hover"
            style={{ borderRadius: "var(--radius-control)" }}
          >
            Try the reception demo
          </Link>
        </div>
      </section>

      <section
        id="pricing"
        className="relative border-t border-border px-5 py-16 sm:px-8 sm:py-20"
      >
        <div className="mx-auto max-w-6xl">
          <p className="type-label text-text-muted">Pricing</p>
          <h2 className="mt-2 max-w-lg type-section">
            Simple plans for independent hostels.
          </h2>
          <p className="mt-3 max-w-xl type-body-sm text-text-secondary">
            Placeholder pricing for demos — editable before any real billing.
            Start with guest access; add community and marketplace when you need
            them.
          </p>
          <ul className="landing-plans mt-10">
            {LANDING_PLANS.map((plan) => (
              <li
                key={plan.name}
                className={`landing-plan${plan.featured ? " landing-plan--featured" : ""}`}
              >
                {plan.featured ? (
                  <p className="type-label text-accent-primary">Most chosen</p>
                ) : plan.id === "pro" ? (
                  <p className="type-label text-accent-primary">Top tier</p>
                ) : (
                  <p className="type-label text-text-muted">Plan</p>
                )}
                <h3 className="mt-2 type-card">{plan.name}</h3>
                <p className="mt-4 flex items-baseline gap-1">
                  <span className="font-[family-name:var(--font-syne)] text-3xl font-bold tracking-tight">
                    {plan.price}
                  </span>
                  <span className="type-caption">{plan.cadence}</span>
                </p>
                <p className="mt-2 type-body-sm text-text-secondary">{plan.blurb}</p>
                <ul className="mt-5 space-y-2">
                  {plan.points.map((point) => (
                    <li key={point} className="type-body-sm text-text-secondary">
                      · {point}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border px-5 py-16 sm:px-8 sm:py-20">
        <div className="mx-auto max-w-6xl">
          <p className="type-label text-text-muted">Five-minute demo</p>
          <h2 className="mt-2 max-w-xl type-section">
            Open Maya&apos;s stay. Copy the Wi‑Fi. See tonight&apos;s dinner on the map.
          </h2>
          <p className="mt-3 max-w-lg type-body text-text-secondary">
            That is the product pitch. Everything else — marketplace, analytics,
            AI — can wait until a hostel is already using the welcome pack.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/guest/access"
              className="bg-accent-primary px-5 py-3.5 font-semibold text-text-on-accent transition-colors hover:bg-accent-primary-hover"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Open the guest demo
            </Link>
            <a
              href="mailto:hello@hostelhub.example?subject=HostelHub%20demo"
              className="border border-border-strong bg-surface-elevated px-5 py-3.5 font-medium text-text-primary transition-colors hover:border-accent-primary"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Request a hostel walkthrough
            </a>
          </div>
        </div>
      </section>

      <footer className="border-t border-border px-5 py-8 sm:px-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-[0.14em] uppercase text-text-muted">
            HostelHub
          </p>
          <p className="type-caption">
            Demo build · sample data only · not production security
          </p>
        </div>
      </footer>
    </div>
  );
}
