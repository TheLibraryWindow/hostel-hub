"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { StaffMobileNav } from "@/components/staff/StaffMobileNav";
import { clearStaffSession } from "@/lib/staff-actions";
import { STAFF_ADMIN_NAV, STAFF_DESK_NAV } from "@/lib/staff-nav";

function NavLink({
  href,
  label,
  active,
}: {
  href: string;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`staff-ops__nav-link${active ? " staff-ops__nav-link--active" : ""}`}
      aria-current={active ? "page" : undefined}
    >
      {label}
    </Link>
  );
}

export function StaffPageShell({
  children,
  hostelName,
  showNav = true,
  showHouseNav = true,
}: {
  children: ReactNode;
  hostelName?: string;
  showNav?: boolean;
  /** When false, House is omitted from desk nav (no floor modules enabled). */
  showHouseNav?: boolean;
}) {
  const pathname = usePathname();
  const deskNav = showHouseNav
    ? STAFF_DESK_NAV
    : STAFF_DESK_NAV.filter((item) => item.id !== "house");

  return (
    <div className="demo-app-shell staff-ops min-h-full">
      <DemoToolbar activeRole="staff" />
      {showNav ? (
        <header className="staff-ops__top">
          <div className="staff-ops__top-inner">
            <div className="staff-ops__brand">
              <span className="staff-ops__mark" aria-hidden />
              <div>
                <p className="staff-ops__product">Staff desk</p>
                {hostelName ? (
                  <p className="staff-ops__hostel">{hostelName}</p>
                ) : null}
              </div>
            </div>
            <nav className="staff-ops__nav" aria-label="Staff sections">
              <div className="staff-ops__nav-group" aria-label="Staff desk">
                {deskNav.map((item) => (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    active={item.match(pathname)}
                  />
                ))}
              </div>
              <div
                className="staff-ops__nav-group staff-ops__nav-group--admin"
                aria-label="Admin"
              >
                {STAFF_ADMIN_NAV.map((item) => (
                  <NavLink
                    key={item.href}
                    href={item.href}
                    label={item.label}
                    active={item.match(pathname)}
                  />
                ))}
              </div>
            </nav>
            <div className="staff-ops__actions">
              <Link href="/guest" className="staff-ops__ghost">
                Preview guest
              </Link>
              <form action={clearStaffSession}>
                <button type="submit" className="staff-ops__primary">
                  Sign out
                </button>
              </form>
            </div>
          </div>
        </header>
      ) : null}
      <div className={`staff-ops__body${showNav ? " pb-staff-nav" : ""}`}>
        {children}
      </div>
      {showNav ? <StaffMobileNav showHouseNav={showHouseNav} /> : null}
    </div>
  );
}
