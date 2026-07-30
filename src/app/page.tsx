import Image from "next/image";
import Link from "next/link";
import { DEMO_HOSTEL_CODE, DEMO_STAY_PIN } from "@/data/demo/credentials";

export default function HomePage() {
  return (
    <div className="min-h-full bg-background text-text-primary">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
        <p className="font-[family-name:var(--font-fraunces)] text-xl tracking-tight">
          HostelHub
        </p>
        <nav className="flex items-center gap-3 text-sm">
          <Link
            href="/guest/access"
            className="rounded-full px-3 py-2 text-text-secondary hover:text-text-primary"
          >
            Guest access
          </Link>
          <Link
            href="/guest/access"
            className="rounded-full bg-accent-primary px-4 py-2.5 font-medium text-text-on-accent hover:bg-accent-primary-hover"
          >
            Try the demo
          </Link>
        </nav>
      </header>

      <main>
        <section className="relative mx-auto max-w-5xl overflow-hidden px-5 pb-16 pt-6">
          <div className="grid items-end gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div className="animate-fade-rise">
              <p className="type-label text-accent-primary">For hostels & travellers</p>
              <h1 className="mt-4 type-hero max-w-xl">
                Everything your hostel guests need, in one place.
              </h1>
              <p className="mt-5 max-w-md type-body text-text-secondary">
                A digital welcome pack, city guide and social companion for guests —
                and a calmer day for reception.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  href="/guest/access"
                  className="rounded-full bg-surface-inverse px-5 py-3.5 font-medium text-text-inverse"
                >
                  Guest access
                </Link>
                <Link
                  href="/guest/access"
                  className="rounded-full border border-border-strong bg-surface-elevated px-5 py-3.5 font-medium"
                >
                  Open demo stay
                </Link>
              </div>
              <p className="mt-4 type-caption">
                Demo: hostel code <strong>{DEMO_HOSTEL_CODE}</strong>, PIN{" "}
                <strong>{DEMO_STAY_PIN}</strong>
              </p>
            </div>

            <div className="relative animate-fade-rise animate-delay-2 overflow-hidden rounded-[1.75rem] shadow-lift">
              <div className="relative aspect-[4/5]">
                <Image
                  src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80"
                  alt="Travellers gathering in a warm hostel courtyard"
                  fill
                  priority
                  className="object-cover"
                  sizes="(max-width: 1024px) 100vw, 480px"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-text-inverse">
                  <p className="type-label text-accent-peach">Guest preview</p>
                  <p className="mt-2 type-section text-text-inverse">
                    Good afternoon, Maya.
                  </p>
                  <p className="mt-1 type-body-sm text-text-inverse/80">
                    You’re staying at The Garden Hostel · Madrid
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-surface px-5 py-14">
          <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-3">
            {[
              {
                title: "Arrive with certainty",
                body: "Room, Wi-Fi, check-out and house notes without queueing at reception.",
              },
              {
                title: "Discover the city",
                body: "Curated places and hostel events that feel like a local tip, not a brochure.",
              },
              {
                title: "Meet other travellers",
                body: "Join dinners, walks and language exchanges while your stay is active.",
              },
            ].map((item) => (
              <div key={item.title}>
                <h2 className="type-section">{item.title}</h2>
                <p className="mt-3 type-body-sm text-text-secondary">{item.body}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
