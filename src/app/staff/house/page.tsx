import type { Metadata } from "next";
import { AnnouncementForm, HouseContentForm } from "@/components/staff/StaffForms";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  getStaffHostel,
  listStaffAnnouncements,
} from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "House content",
};

export default async function StaffHousePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");
  const announcements = listStaffAnnouncements(hostel.id);

  return (
    <StaffPageShell hostelName={hostel.name}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">House</p>
          <h1 className="staff-page-title">Content & announcements</h1>
          <p className="staff-lead">
            Demo edits live in memory until the server restarts.
          </p>
        </header>

        <div className="staff-panel-grid">
          <section className="staff-panel staff-panel--wide">
            <h2 className="staff-title">House content</h2>
            <p className="staff-lead">Wi‑Fi, hours, and arrival notes guests see on House.</p>
            <div className="mt-5">
              <HouseContentForm hostel={hostel} />
            </div>
          </section>
          <section className="staff-panel">
            <h2 className="staff-title">Publish a notice</h2>
            <p className="staff-lead">Shows on guest House while active today.</p>
            <div className="mt-4">
              <AnnouncementForm />
            </div>
            <ul className="mt-6 space-y-3">
              {announcements.slice(0, 5).map((a) => (
                <li key={a.id} className="staff-notice">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="type-body-sm font-medium">{a.title}</p>
                    <StatusChip tone={a.priority === "high" ? "warning" : "neutral"}>
                      {a.priority}
                    </StatusChip>
                  </div>
                  <p className="mt-1 type-caption text-text-secondary">{a.message}</p>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>
    </StaffPageShell>
  );
}
