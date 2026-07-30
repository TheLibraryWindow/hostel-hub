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
import { getPendingStaysLive } from "@/data/demo/stay-store";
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
  const pendingStays = getPendingStaysLive(hostel.id);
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
              Desk story: Setup → Invite → Check in. Guests scan, enter a PIN,
              then unlock after you authorise arrival.
            </p>
          </div>
        </header>

        <div className="staff-mega">
          <Link href="/staff/invite" className="staff-mega__primary">
            <p className="staff-kicker">Invite</p>
            <h2 className="staff-title">Get guests in &lt;30s</h2>
            <p className="staff-lead">
              QR and short link with hostel code prefilled, plus printable stay
              PINs for the desk.
            </p>
            <span className="staff-mega__cta">Open invite desk →</span>
          </Link>
          <div className="staff-mega__stack">
            <Link href="/staff/setup" className="staff-mega__card">
              <p className="staff-kicker">Setup</p>
              <h3 className="staff-title">Hostel profile</h3>
              <p className="staff-lead">
                Name, address, Wi‑Fi, door codes, check-in times.
              </p>
            </Link>
            <Link href="/staff/guests" className="staff-mega__card">
              <p className="staff-kicker">Guests</p>
              <h3 className="staff-title">
                {pendingStays.length} pending · {activeStays.length} in
              </h3>
              <p className="staff-lead">
                Check in pending arrivals to unlock House / Out / People.
              </p>
            </Link>
          </div>
          <div className="staff-mega__bar">
            <div>
              <p className="staff-kicker">Quick snapshot</p>
              <p className="type-body-sm">
                {roomCount} rooms · {liveNotices} live notice
                {liveNotices === 1 ? "" : "s"} ·{" "}
                {activeStays
                  .slice(0, 3)
                  .map((s) => getTravellerById(s.travellerId)?.firstName)
                  .filter(Boolean)
                  .join(" · ")}
                {activeStays.length > 3 ? " · …" : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/staff/appearance" className="staff-ops__ghost">
                Guest app
              </Link>
              <Link href="/staff/house" className="staff-ops__ghost">
                House content
              </Link>
              <Link href="/staff/guests" className="staff-ops__primary">
                View roster
              </Link>
            </div>
          </div>
        </div>
      </main>
    </StaffPageShell>
  );
}
