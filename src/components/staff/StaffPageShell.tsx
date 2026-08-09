"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { WalkthroughHost } from "@/components/demo/WalkthroughHost";
import { StaffMobileNav } from "@/components/staff/StaffMobileNav";
import { clearStaffSession } from "@/lib/staff-actions";
import { STAFF_ADMIN_NAV, STAFF_DESK_NAV } from "@/lib/staff-nav";
import {
  staffNavVisibility,
  staffRoleLabel,
  type StaffRole,
} from "@/lib/staff-roles";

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
  staffRole = "owner",
  showNav = true,
  showHouseNav = true,
}: {
  children: ReactNode;
  hostelName?: string;
  staffRole?: StaffRole;
  showNav?: boolean;
  /** When false, House is omitted from desk nav (no floor modules enabled). */
  showHouseNav?: boolean;
}) {
  const pathname = usePathname();
  const vis = staffNavVisibility(staffRole);
  const deskNav = STAFF_DESK_NAV.filter((item) => {
    if (item.id === "overview") return vis.desk;
    if (item.id === "arrivals") return vis.arrivals;
    if (item.id === "house") return showHouseNav && vis.house;
    if (item.id === "invite") return vis.invite;
    if (item.id === "guests") return vis.guests;
    if (item.id === "events") return vis.events;
    return true;
  });
  const adminNav = vis.admin ? STAFF_ADMIN_NAV : [];

  return (
    <div className="demo-app-shell staff-ops min-h-full">
      <DemoToolbar activeRole="staff" />
      {showNav ? (
        <header className="staff-ops__top">
          <div className="staff-ops__top-inner">
            <Link href="/" className="staff-ops__brand" aria-label="HostelHub home">
              <span className="staff-ops__mark" aria-hidden />
              <div>
                <p className="staff-ops__product">HostelHub</p>
                {hostelName ? (
                  <p className="staff-ops__hostel">{hostelName}</p>
                ) : null}
                <p className="staff-ops__role type-caption text-text-muted">
                  Signed in as {staffRoleLabel(staffRole)}
                </p>
              </div>
            </Link>
            <nav className="staff-ops__nav" aria-label="Staff sections">
              {deskNav.length > 0 ? (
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
              ) : null}
              {adminNav.length > 0 ? (
                <div
                  className="staff-ops__nav-group staff-ops__nav-group--admin"
                  aria-label="Admin"
                >
                  {adminNav.map((item) => (
                    <NavLink
                      key={item.href}
                      href={item.href}
                      label={item.label}
                      active={item.match(pathname)}
                    />
                  ))}
                </div>
              ) : null}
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
      ) : (
        <header className="staff-ops__top">
          <div className="staff-ops__top-inner">
            <Link href="/" className="staff-ops__brand" aria-label="HostelHub home">
              <span className="staff-ops__mark" aria-hidden />
              <div>
                <p className="staff-ops__product">HostelHub</p>
              </div>
            </Link>
          </div>
        </header>
      )}
      <div className={`staff-ops__body${showNav ? " pb-staff-nav" : ""}`}>
        {children}
      </div>
      {showNav ? (
        <StaffMobileNav
          showHouseNav={showHouseNav}
          staffRole={staffRole}
        />
      ) : null}
      <WalkthroughHost />
    </div>
  );
}
