import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { DEMO_HOSTEL_CODE, DEMO_STAY_PIN } from "@/data/demo/credentials";
import { LANDING_PLANS } from "@/lib/plans";

const guestBeats = [
  {
    title: "Unlock with a stay PIN",
    body: "Hostel code + the 6-digit PIN from check-in. No app store download, no account for a single stay.",
  },
  {
    title: "House opens on their phone",
    body: "Wi‑Fi (tap to copy), door notes, checkout, house rules, and the balance they still owe — settle without chasing a card at the desk.",
  },
  {
    title: "Out, events, and deals",
    body: "Hostel events plus recommended places on a map in your look. Pro houses add scouted nights and venue deals.",
  },
  {
    title: "Meet people safely",
    body: "Optional hangouts from guests staying now. Room and bed stay private.",
  },
] as const;

const receptionBeats = [
  {
    title: "Arrivals without retyping",
    body: "Import today’s bookings, assign a bed, check them in, and hand over a PIN — or revoke it when they leave.",
  },
  {
    title: "Fewer “what’s the Wi‑Fi?” loops",
    body: "Guests open the welcome pack on their phone instead of queueing for passwords, door codes, and house rules.",
  },
  {
    title: "One desk for the shift",
    body: "Occupancy and money owed at a glance, guest files with notes and history, and announcements pushed to current stays.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="demo-app-shell landing min-h-full bg-background text-text-primary">
      <DemoToolbar />

      <section className="landing-hero relative isolate overflow-hidden text-text-inverse">
        <Image
          src="https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=2400&q=80"
          alt="Madrid city street at dusk — warm lights along Gran Vía"
          fill
          priority
          className="object-cover object-[center_42%] animate-hero-drift"
          sizes="100vw"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(115deg,rgba(8,36,42,0.92)_0%,rgba(8,36,42,0.72)_42%,rgba(8,36,42,0.45)_70%,rgba(15,58,66,0.55)_100%)]"
          aria-hidden
        />
        <div className="hh-grain absolute inset-0 opacity-40" aria-hidden />

        <header className="landing-hero__nav">
          <BrandMark
            label="HostelHub"
            className="hh-brand--inverse"
            homeLabel="HostelHub home"
          />
          <nav className="landing-hero__links" aria-label="Primary">
            <a
              href="#pricing"
              className="landing-hero__link landing-hero__link--pricing"
            >
              Pricing
            </a>
            <Link href="/guest/access" className="landing-hero__link">
              Guest
            </Link>
            <Link href="/staff/access" className="landing-hero__link">
              Reception
            </Link>
            <Link
              href="/demo"
              className="landing-hero__cta"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Watch sales demo
            </Link>
          </nav>
        </header>

        <div className="landing-hero__stage">
          <p className="brand-mark animate-fade-rise text-text-inverse">
            HostelHub
          </p>

          <div className="landing-hero__split">
            <div className="landing-hero__copy">
              <h1 className="animate-fade-rise animate-delay-1 type-hero text-text-inverse">
                Check them in. Hand them a PIN. Their stay lives on their phone.
              </h1>
              <p className="mt-4 max-w-md animate-fade-rise animate-delay-2 type-body text-text-inverse/80">
                HostelHub is the digital welcome pack for independent hostels:
                Wi‑Fi and stay notes, house rules, events and Out on a map, and a
                calm way to meet people — while reception runs arrivals, PINs,
                and fewer repeat questions.
              </p>
              <div className="mt-8 flex flex-wrap gap-3 animate-fade-rise animate-delay-3">
                <Link
                  href="/demo"
                  className="bg-accent-primary px-5 py-3.5 font-semibold text-text-on-accent transition-transform hover:translate-y-[-1px] hover:bg-accent-primary-hover"
                  style={{ borderRadius: "var(--radius-control)" }}
                >
                  Watch the sales demo
                </Link>
                <Link
                  href="/guest/access"
                  className="border border-text-inverse/35 bg-text-inverse/10 px-5 py-3.5 font-medium text-text-inverse backdrop-blur-sm transition-colors hover:bg-text-inverse/18"
                  style={{ borderRadius: "var(--radius-control)" }}
                >
                  Open guest demo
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
                Madrid demo · code{" "}
                <strong className="text-text-inverse">{DEMO_HOSTEL_CODE}</strong>
                {" · "}PIN{" "}
                <strong className="text-text-inverse">{DEMO_STAY_PIN}</strong>
              </p>
            </div>

            <aside
              className="landing-preview animate-fade-rise animate-delay-3"
              aria-label="Welcome pack and desk preview"
            >
              <p className="type-label text-accent-peach/90">How it works</p>
              <div className="landing-preview__frame mt-3">
                <p className="type-caption text-text-muted">On their phone</p>
                <p className="mt-2 font-[family-name:var(--font-syne)] text-xl font-bold tracking-tight text-text-primary">
                  Digital welcome pack
                </p>
                <p className="mt-1 type-body-sm text-text-secondary">
                  Unlock with hostel code + stay PIN — this stay only.
                </p>

                <div className="landing-preview__creds mt-4">
                  <div>
                    <p className="type-label text-text-muted">Hostel code</p>
                    <p className="mt-0.5 font-[family-name:var(--font-syne)] text-sm font-bold tracking-wide text-text-primary">
                      {DEMO_HOSTEL_CODE}
                    </p>
                  </div>
                  <div>
                    <p className="type-label text-text-muted">Stay PIN</p>
                    <p className="mt-0.5 font-[family-name:var(--font-syne)] text-sm font-bold tracking-wide text-text-primary">
                      {DEMO_STAY_PIN}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2">
                  <div className="landing-preview__chip landing-preview__chip--jade">
                    <p className="type-label">Wi‑Fi</p>
                    <p className="mt-1 type-body-sm font-medium">
                      Tap to copy
                    </p>
                    <p className="mt-0.5 type-caption">Door · checkout · rules</p>
                  </div>
                  <div className="landing-preview__chip landing-preview__chip--mist">
                    <p className="type-label">People</p>
                    <p className="mt-1 type-body-sm font-medium">Hangouts</p>
                    <p className="mt-0.5 type-caption">No room numbers</p>
                  </div>
                </div>

                <div className="landing-preview__event mt-3">
                  <p className="type-label text-accent-peach/90">Out &amp; events</p>
                  <p className="mt-1 type-body-sm font-medium text-text-inverse">
                    Tonight on the map
                  </p>
                  <p className="mt-0.5 type-caption text-text-inverse/70">
                    Hostel dinner · nearby places · Pro deals
                  </p>
                </div>

                <div className="landing-preview__desk mt-3">
                  <p className="type-label text-text-muted">At reception</p>
                  <p className="mt-1 type-body-sm font-medium text-text-primary">
                    Check in → issue PIN → fewer queues
                  </p>
                  <p className="mt-0.5 type-caption text-text-secondary">
                    Arrivals, guest files, announcements
                  </p>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-border px-5 py-16 sm:px-8 sm:py-20">
        <div className="hh-atmosphere" aria-hidden />
        <div className="relative mx-auto max-w-6xl">
          <p className="type-label text-text-muted">For guests</p>
          <h2 className="mt-2 max-w-lg type-section">
            After the PIN, everything they ask the desk for — already on their phone.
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
            Run the desk: arrivals, PINs, guest history — without repeating Wi‑Fi all day.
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
            Plans that grow with the house — from welcome pack to full desk ops.
          </h2>
          <p className="mt-3 max-w-xl type-body-sm text-text-secondary">
            Demo pricing only — editable before real billing. Start with PIN
            access and stay essentials; add People, richer Out events, and
            scouted deals when you need them.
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
          <p className="type-label text-text-muted">Sales walkthrough</p>
          <h2 className="mt-2 max-w-xl type-section">
            Booking → welcome email → desk check-in → PIN unlock → House, Out, People.
          </h2>
          <p className="mt-3 max-w-lg type-body text-text-secondary">
            The live demo walks that path in the real app. Start with the welcome
            pack and desk; marketplace and AI can wait until a hostel is already
            using it.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/demo"
              className="bg-accent-primary px-5 py-3.5 font-semibold text-text-on-accent transition-colors hover:bg-accent-primary-hover"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Watch the sales demo
            </Link>
            <Link
              href="/guest/access"
              className="border border-border-strong bg-surface-elevated px-5 py-3.5 font-medium text-text-primary transition-colors hover:border-accent-primary"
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
          <BrandMark label="HostelHub" />
          <p className="type-caption">
            Demo build · sample data only · not production security
          </p>
        </div>
      </footer>
    </div>
  );
}
