"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const items = [
  { href: "/guest", label: "Home", match: (p: string) => p === "/guest" },
  {
    href: "/guest/stay",
    label: "Stay",
    match: (p: string) => p.startsWith("/guest/stay"),
  },
  {
    href: "/guest/explore",
    label: "Explore",
    match: (p: string) => p.startsWith("/guest/explore"),
  },
  {
    href: "/guest/events",
    label: "Events",
    match: (p: string) => p.startsWith("/guest/events"),
  },
  {
    href: "/guest/you",
    label: "You",
    match: (p: string) => p.startsWith("/guest/you") || p.startsWith("/guest/meet"),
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
    case "Home":
      return (
        <svg {...common}>
          <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" />
        </svg>
      );
    case "Stay":
      return (
        <svg {...common}>
          <path d="M4 19V8.5A2.5 2.5 0 0 1 6.5 6h11A2.5 2.5 0 0 1 20 8.5V19" />
          <path d="M2 19h20" />
          <path d="M8 11h.01M12 11h.01M16 11h.01" />
        </svg>
      );
    case "Explore":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="m10.5 10.5 5-1.5-1.5 5-5 1.5 1.5-5Z" />
        </svg>
      );
    case "Events":
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M8 3v4M16 3v4M4 10h16" />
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

export function GuestMobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Guest"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-surface-elevated/95 backdrop-blur-md"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto flex h-[4.5rem] w-full max-w-3xl items-stretch justify-between px-2 sm:px-4">
        {items.map((item) => {
          const active = item.match(pathname);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                className={`flex h-full flex-col items-center justify-center gap-1 rounded-md transition-colors ${
                  active ? "text-accent-primary" : "text-text-muted"
                }`}
                aria-current={active ? "page" : undefined}
              >
                <NavIcon name={item.label} active={active} />
                <span className="text-[0.6875rem] font-medium tracking-wide">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
