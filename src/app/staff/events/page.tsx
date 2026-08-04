import type { Metadata } from "next";
import Link from "next/link";
import { StaffEventsPanel } from "@/components/staff/StaffEventsPanel";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { listEventsForHostel } from "@/data/demo/event-store";
import { getStaffHostel } from "@/data/demo/staff-store";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability, staffHomePath } from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Events",
};

export default async function StaffEventsPage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  if (!hasStaffCapability(session.role, "announcements")) {
    redirect(staffHomePath(session.role));
  }
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));
  const events = listEventsForHostel(hostel.id);

  return (
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Staff desk · Events</p>
          <h1 className="staff-page-title">Events calendar</h1>
          <p className="staff-lead">
            Plan hostel events on the calendar — they show on guest Out.{" "}
            <Link href="/guest/out" className="underline underline-offset-2">
              Preview Out
            </Link>
          </p>
        </header>
        <StaffEventsPanel events={events} />
      </main>
    </StaffPageShell>
  );
}
