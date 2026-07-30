import type { Metadata } from "next";
import Link from "next/link";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  getActiveStaysForHostel,
  getTravellerById,
  rooms as allRooms,
} from "@/data/demo/seed";
import {
  getStaffHostel,
  listStaffAnnouncements,
} from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Staff overview",
};

export default async function StaffOverviewPage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const activeStays = getActiveStaysForHostel(hostel.id);
  const announcements = listStaffAnnouncements(hostel.id);
  const now = new Date();
  const liveNotices = announcements.filter(
    (a) => new Date(a.startsAt) <= now && new Date(a.endsAt) >= now,
  ).length;
  const roomCount = allRooms.filter((r) => r.hostelId === hostel.id).length;

  return (
    <StaffPageShell hostelName={hostel.name}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <div>
            <p className="staff-kicker">Control center</p>
            <h1 className="staff-page-title">Today at {hostel.name}</h1>
            <p className="staff-lead">
              Ops console for guest appearance, house content, and in-house
              guests — separate from the guest chapter app.
            </p>
          </div>
        </header>

        <div className="staff-mega">
          <Link href="/staff/guests" className="staff-mega__primary">
            <p className="staff-kicker">Guests</p>
            <h2 className="staff-title">{activeStays.length} checked in</h2>
            <p className="staff-lead">
              Across {roomCount} rooms — foldable room lists with beds, photos,
              and stay dates.
            </p>
            <span className="staff-mega__cta">Open guest roster →</span>
          </Link>
          <div className="staff-mega__stack">
            <Link href="/staff/appearance" className="staff-mega__card">
              <p className="staff-kicker">Guest app</p>
              <h3 className="staff-title">Appearance</h3>
              <p className="staff-lead">
                Colour sets, hostel name, passport & wheel toggles.
              </p>
            </Link>
            <Link href="/staff/house" className="staff-mega__card">
              <p className="staff-kicker">House</p>
              <h3 className="staff-title">Content & notices</h3>
              <p className="staff-lead">
                Wi‑Fi, hours, and {liveNotices} live notice
                {liveNotices === 1 ? "" : "s"} today.
              </p>
            </Link>
          </div>
          <div className="staff-mega__bar">
            <div>
              <p className="staff-kicker">Quick snapshot</p>
              <p className="type-body-sm">
                {activeStays.slice(0, 3).map((s) => {
                  const t = getTravellerById(s.travellerId);
                  return t?.firstName;
                }).filter(Boolean).join(" · ")}
                {activeStays.length > 3 ? " · …" : ""}
              </p>
            </div>
            <Link href="/staff/guests" className="staff-ops__primary">
              View all guests
            </Link>
          </div>
        </div>
      </main>
    </StaffPageShell>
  );
}
