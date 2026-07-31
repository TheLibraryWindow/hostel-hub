"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { STAFF_ADMIN_SECTIONS } from "@/lib/staff-nav";

/** Sectioned Admin chrome — sidebar on desktop, horizontal tabs on mobile. */
export function StaffAdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="staff-admin">
      <header className="staff-ops__page-head staff-admin__head">
        <p className="staff-kicker">Admin</p>
        <h1 className="staff-page-title">Hostel settings</h1>
        <p className="staff-lead">
          Configure profile, appearance, essentials, House ops modules and guide
          cards. Day-to-day check-ins, invites and notices stay on the Staff desk.
        </p>
      </header>

      <div className="staff-admin__layout">
        <nav className="staff-admin__nav" aria-label="Admin sections">
          <ul className="staff-admin__nav-list">
            {STAFF_ADMIN_SECTIONS.map((section) => {
              const active = section.match(pathname);
              return (
                <li key={section.href}>
                  <Link
                    href={section.href}
                    className={`staff-admin__nav-link${active ? " staff-admin__nav-link--active" : ""}`}
                    aria-current={active ? "page" : undefined}
                  >
                    <span className="staff-admin__nav-label">{section.label}</span>
                    <span className="staff-admin__nav-blurb">{section.blurb}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="staff-admin__content">{children}</div>
      </div>
    </div>
  );
}
