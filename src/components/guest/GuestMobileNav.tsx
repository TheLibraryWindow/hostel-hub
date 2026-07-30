"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  {
    href: "/guest",
    label: "House",
    match: (p: string) => p === "/guest",
  },
  {
    href: "/guest/out",
    label: "Out",
    match: (p: string) =>
      p.startsWith("/guest/out") ||
      p.startsWith("/guest/explore") ||
      p.startsWith("/guest/events"),
  },
  {
    href: "/guest/meet",
    label: "People",
    match: (p: string) => p.startsWith("/guest/meet"),
  },
  {
    href: "/guest/you",
    label: "You",
    match: (p: string) => p.startsWith("/guest/you"),
  },
] as const;

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const stroke = active ? "var(--accent-primary)" : "var(--text-muted)";
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke,
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "House":
      return (
        <svg {...common}>
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" />
        </svg>
      );
    case "Out":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="m10.5 10.5 5-1.5-1.5 5-5 1.5 1.5-5Z" />
        </svg>
      );
    case "People":
      return (
        <svg {...common}>
          <path d="M8.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
          <path d="M15.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
          <path d="M3.5 19.5a5 5 0 0 1 10 0" />
          <path d="M10.5 19.5a5 5 0 0 1 10 0" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="9" r="3.5" />
          <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" />
        </svg>
      );
  }
}

/** Bottom dock on phone / phone-preview; side rail on wide desktop. */
export function GuestMobileNav() {
  const pathname = usePathname();

  const links = items.map((item) => {
    const active = item.match(pathname);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          className={`guest-nav__link${active ? " guest-nav__link--active" : ""}`}
          aria-current={active ? "page" : undefined}
        >
          <NavIcon name={item.label} active={active} />
          <span className="guest-nav__label">{item.label}</span>
        </Link>
      </li>
    );
  });

  return (
    <>
      <nav
        aria-label="Guest chapters"
        className="guest-nav guest-nav--rail"
      >
        <p className="guest-nav__brand">HostelHub</p>
        <ul className="guest-nav__list">{links}</ul>
      </nav>
      <nav
        aria-label="Guest chapters"
        className="guest-nav guest-nav--dock"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="guest-nav__list guest-nav__list--dock">{links}</ul>
      </nav>
    </>
  );
}
