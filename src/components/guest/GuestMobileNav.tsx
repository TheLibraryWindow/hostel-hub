"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrandMark } from "@/components/BrandMark";
import { useHostelDisplayName } from "@/components/guest/GuestAppearanceProvider";
import { DEFAULT_DISPLAY_NAME } from "@/data/demo/guest-appearance";

const items = [
  {
    href: "/guest",
    label: "House",
    chapter: "house" as const,
    match: (p: string) => p === "/guest",
  },
  {
    href: "/guest/info",
    label: "Info",
    chapter: "info" as const,
    match: (p: string) => p.startsWith("/guest/info"),
  },
  {
    href: "/guest/out",
    label: "Out",
    chapter: "out" as const,
    match: (p: string) =>
      p.startsWith("/guest/out") || p.startsWith("/guest/explore"),
  },
  {
    href: "/guest/events",
    label: "Events",
    chapter: "events" as const,
    match: (p: string) => p.startsWith("/guest/events"),
  },
  {
    href: "/guest/meet",
    label: "People",
    chapter: "people" as const,
    match: (p: string) => p.startsWith("/guest/meet"),
  },
  {
    href: "/guest/you",
    label: "You",
    chapter: "you" as const,
    match: (p: string) => p.startsWith("/guest/you"),
  },
] as const;

type Chapter = (typeof items)[number]["chapter"];

function NavIcon({ chapter }: { chapter: Chapter }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (chapter) {
    case "house":
      return (
        <svg {...common}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9.5 20v-6.5h5V20" />
        </svg>
      );
    case "info":
      return (
        <svg {...common}>
          <path d="M6 4.5h9.5L18 7.5V19.5H6V4.5Z" />
          <path d="M15 4.5V7.5h3" />
          <path d="M9 11h6M9 14.5h4.5" />
        </svg>
      );
    case "out":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21" />
          <path
            d="m12 8 1.6 3.2L17 13l-3.4 1.2L12 17.5l-1.6-3.3L7 13l3.4-1.8L12 8Z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      );
    case "events":
      return (
        <svg {...common}>
          <rect x="3.5" y="5" width="17" height="15" rx="2" />
          <path d="M3.5 9.5h17M8 3v4M16 3v4" />
          <path d="M8 13h3M13 13h3M8 16.5h3" />
        </svg>
      );
    case "people":
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.1" />
          <circle cx="16.5" cy="9" r="2.5" />
          <path d="M3.2 19.5c.4-3.2 2.8-5 5.8-5s5.4 1.8 5.8 5" />
          <path d="M13.2 19.5c.25-2.1 1.55-3.4 3.3-3.4 1.9 0 3.2 1.3 3.5 3.4" />
        </svg>
      );
    case "you":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="9" />
          <circle cx="12" cy="10" r="3" />
          <path d="M7.2 18.2a5.4 5.4 0 0 1 9.6 0" />
        </svg>
      );
  }
}

/** Bottom dock on phone / phone-preview; side rail on wide desktop. */
export function GuestMobileNav({
  hostelId,
  fallbackName = DEFAULT_DISPLAY_NAME,
}: {
  hostelId: string;
  fallbackName?: string;
}) {
  const pathname = usePathname();
  const hostelName = useHostelDisplayName(hostelId, fallbackName);

  const links = items.map((item) => {
    const active = item.match(pathname);
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          data-chapter={item.chapter}
          className={`guest-nav__link${active ? " guest-nav__link--active" : ""}`}
          aria-current={active ? "page" : undefined}
        >
          <span className="guest-nav__icon" aria-hidden>
            <NavIcon chapter={item.chapter} />
          </span>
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
        <BrandMark
          label={hostelName}
          href="/guest"
          homeLabel={`${hostelName} home`}
          className="guest-nav__brand hh-brand--rail"
        />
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
