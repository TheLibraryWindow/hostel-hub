"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { clearStaffSession } from "@/lib/staff-actions";

const NAV = [
  { href: "/staff", label: "Overview", match: (p: string) => p === "/staff" },
  {
    href: "/staff/setup",
    label: "Setup",
    match: (p: string) => p.startsWith("/staff/setup"),
  },
  {
    href: "/staff/invite",
    label: "Invite",
    match: (p: string) => p.startsWith("/staff/invite"),
  },
  {
    href: "/staff/guests",
    label: "Guests",
    match: (p: string) => p.startsWith("/staff/guests"),
  },
  {
    href: "/staff/appearance",
    label: "Guest app",
    match: (p: string) => p.startsWith("/staff/appearance"),
  },
  {
    href: "/staff/house",
    label: "House",
    match: (p: string) => p.startsWith("/staff/house"),
  },
] as const;

export function StaffPageShell({
  children,
  hostelName,
  showNav = true,
}: {
  children: ReactNode;
  hostelName?: string;
  showNav?: boolean;
}) {
  const pathname = usePathname();

  return (
    <div className="demo-app-shell staff-ops min-h-full">
      <DemoToolbar activeRole="staff" />
      {showNav ? (
        <header className="staff-ops__top">
          <div className="staff-ops__top-inner">
            <div className="staff-ops__brand">
              <span className="staff-ops__mark" aria-hidden />
              <div>
                <p className="staff-ops__product">HostelHub Staff</p>
                {hostelName ? (
                  <p className="staff-ops__hostel">{hostelName}</p>
                ) : null}
              </div>
            </div>
            <nav className="staff-ops__nav" aria-label="Staff sections">
              {NAV.map((item) => {
                const active = item.match(pathname);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`staff-ops__nav-link${active ? " staff-ops__nav-link--active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    {item.label}
                  </Link>
                );
              })}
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
      <div className="staff-ops__body">{children}</div>
    </div>
  );
}
