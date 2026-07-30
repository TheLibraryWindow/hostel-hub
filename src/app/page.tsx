import Image from "next/image";
import Link from "next/link";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { DEMO_HOSTEL_CODE, DEMO_STAY_PIN } from "@/data/demo/credentials";

const chapters = [
  {
    step: "01",
    title: "Unlock the house",
    body: "Hostel code + stay PIN — no account, just arrival.",
  },
  {
    step: "02",
    title: "Ground yourself",
    body: "Room, Wi‑Fi, doors and house notes in one place.",
  },
  {
    step: "03",
    title: "Step out",
    body: "Places and happenings share one map around the hostel.",
  },
  {
    step: "04",
    title: "Meet people",
    body: "Hangouts and tips from guests staying now — room numbers stay private.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="demo-app-shell min-h-full bg-background text-text-primary">
      <DemoToolbar />
      <section className="relative isolate min-h-[100dvh] overflow-hidden text-text-inverse">
        <Image
          src="https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=2000&q=80"
          alt="Travellers gathering in a warm hostel courtyard at golden hour"
          fill
          priority
          className="object-cover animate-hero-drift"
          sizes="100vw"
        />
        <div
          className="absolute inset-0 bg-[linear-gradient(115deg,rgba(8,36,42,0.88)_0%,rgba(8,36,42,0.55)_42%,rgba(8,36,42,0.28)_68%,rgba(15,58,66,0.45)_100%)]"
          aria-hidden
        />
        <div className="hh-grain absolute inset-0 opacity-40" aria-hidden />

        <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-5 sm:px-8 sm:pt-7">
          <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-[0.18em] uppercase text-text-inverse/80">
            HostelHub
          </p>
          <nav className="flex items-center gap-1 text-sm sm:gap-2">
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
              Open a stay
            </Link>
          </nav>
        </header>

        <div className="relative z-10 mx-auto flex min-h-[calc(100dvh-5.5rem)] w-full max-w-6xl flex-col justify-end px-5 pb-12 pt-16 sm:px-8 sm:pb-16">
          <p className="brand-mark animate-fade-rise text-text-inverse">
            HostelHub
          </p>
          <h1 className="mt-4 max-w-xl animate-fade-rise animate-delay-1 type-hero text-text-inverse">
            A stay in four chapters.
          </h1>
          <p className="mt-4 max-w-md animate-fade-rise animate-delay-2 type-body text-text-inverse/80">
            House · Out · People · You — from the door code to who else is in
            the house tonight.
          </p>
          <div className="mt-8 flex flex-wrap gap-3 animate-fade-rise animate-delay-3">
            <Link
              href="/guest/access"
              className="bg-accent-primary px-5 py-3.5 font-semibold text-text-on-accent transition-transform hover:translate-y-[-1px] hover:bg-accent-primary-hover"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              Guest access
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
            Demo · hostel code{" "}
            <strong className="text-text-inverse">{DEMO_HOSTEL_CODE}</strong>
            {" · "}PIN{" "}
            <strong className="text-text-inverse">{DEMO_STAY_PIN}</strong>
          </p>
        </div>
      </section>

      <section className="relative overflow-hidden border-t border-border px-5 py-16 sm:px-8 sm:py-20">
        <div className="hh-atmosphere" aria-hidden />
        <div className="relative mx-auto max-w-6xl">
          <p className="type-label text-text-muted">How a stay moves</p>
          <h2 className="mt-2 max-w-lg type-section">
            Not a dashboard of everything — a rhythm from arrival to people.
          </h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {chapters.map((chapter, index) => (
              <li
                key={chapter.step}
                className={`animate-fade-rise border-t-2 border-accent-primary pt-5 ${index === 1 ? "animate-delay-1" : ""} ${index === 2 ? "animate-delay-2" : ""} ${index === 3 ? "animate-delay-3" : ""}`}
              >
                <p className="font-[family-name:var(--font-syne)] text-sm font-bold tracking-[0.14em] text-accent-primary">
                  {chapter.step}
                </p>
                <h3 className="mt-3 type-card">{chapter.title}</h3>
                <p className="mt-2 type-body-sm text-text-secondary">
                  {chapter.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  );
}
