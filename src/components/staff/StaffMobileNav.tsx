"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { STAFF_NAV, type StaffNavId } from "@/lib/staff-nav";
import {
  staffNavVisibility,
  type StaffRole,
} from "@/lib/staff-roles";

function NavIcon({ id }: { id: StaffNavId }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (id) {
    case "overview":
      return (
        <svg {...common}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.2" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.2" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.2" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.2" />
        </svg>
      );
    case "house":
      return (
        <svg {...common}>
          <path d="M4 11.5 12 4.5l8 7" />
          <path d="M6.5 10.5V19h11v-8.5" />
          <path d="M10 19v-5h4v5" />
        </svg>
      );
    case "arrivals":
      return (
        <svg {...common}>
          <path d="M4 19h16" />
          <path d="M7 19V9l5-4 5 4v10" />
          <path d="M10 19v-5h4v5" />
        </svg>
      );
    case "invite":
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="m4.5 8 7.5 5.5L19.5 8" />
        </svg>
      );
    case "guests":
      return (
        <svg {...common}>
          <circle cx="9" cy="8.5" r="3" />
          <circle cx="16.2" cy="9.5" r="2.4" />
          <path d="M3.4 19c.4-3 2.6-4.8 5.6-4.8s5.2 1.8 5.6 4.8" />
          <path d="M13.4 19c.2-1.9 1.4-3.1 3-3.1 1.7 0 2.9 1.2 3.2 3.1" />
        </svg>
      );
    case "events":
      return (
        <svg {...common}>
          <rect x="4" y="5" width="16" height="15" rx="2" />
          <path d="M8 3v4M16 3v4M4 10h16" />
        </svg>
      );
    case "admin":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3.2" />
          <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.8 5.8l1.6 1.6M16.6 16.6l1.6 1.6M5.8 18.2l1.6-1.6M16.6 7.4l1.6-1.6" />
        </svg>
      );
  }
}

/** Bottom dock on phone / phone-preview; desktop keeps the top nav in StaffPageShell. */
export function StaffMobileNav({
  showHouseNav = true,
  staffRole = "owner",
}: {
  showHouseNav?: boolean;
  staffRole?: StaffRole;
}) {
  const pathname = usePathname();
  const vis = staffNavVisibility(staffRole);
  const items = STAFF_NAV.filter((item) => {
    if (item.id === "overview") return vis.desk;
    if (item.id === "arrivals") return vis.arrivals;
    if (item.id === "house") return showHouseNav && vis.house;
    if (item.id === "invite") return vis.invite;
    if (item.id === "guests") return vis.guests;
    if (item.id === "events") return vis.events;
    if (item.id === "admin") return vis.admin;
    return true;
  });

  return (
    <nav
      aria-label="Staff desk and Admin"
      className="staff-nav staff-nav--dock"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="staff-nav__list">
        {items.map((item) => {
          const active = item.match(pathname);
          return (
            <li
              key={item.href}
              className={
                item.group === "admin" ? "staff-nav__item--admin" : undefined
              }
            >
              <Link
                href={item.href}
                data-staff-section={item.id}
                data-staff-group={item.group}
                className={`staff-nav__link${active ? " staff-nav__link--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="staff-nav__icon" aria-hidden>
                  <NavIcon id={item.id} />
                </span>
                <span className="staff-nav__label">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
