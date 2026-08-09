import type { Metadata } from "next";
import { StaffInvitePanel } from "@/components/staff/StaffInvitePanel";
import { StaffIssueStayForm } from "@/components/staff/StaffIssueStayForm";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  DEMO_HOSTEL_CODE,
  DEMO_PENDING_PIN,
  DEMO_STAY_PIN,
} from "@/data/demo/credentials";
import {
  beds as allBeds,
  rooms as allRooms,
} from "@/data/demo/seed";
import { getStaffHostel } from "@/data/demo/staff-store";
import { listStaysForHostel } from "@/data/stays";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability, staffHomePath } from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Walk-in",
};

export default async function StaffInvitePage() {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  if (!hasStaffCapability(session.role, "invite")) {
    redirect(staffHomePath(session.role));
  }
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));

  const hostelRooms = allRooms.filter((r) => r.hostelId === hostel.id);
  const roomById = new Map(hostelRooms.map((r) => [r.id, r]));
  const hostelStays = await listStaysForHostel(hostel.id);
  const activeBedIds = new Set(
    hostelStays
      .filter(
        (s) =>
          s.status !== "checked-out" && new Date(s.accessExpiresAt) > new Date(),
      )
      .map((s) => s.bedId),
  );
  const freeBeds = allBeds
    .filter((b) => roomById.has(b.roomId) && !activeBedIds.has(b.id))
    .map((b) => {
      const room = roomById.get(b.roomId)!;
      return {
        bedId: b.id,
        label: `${room.name} · ${b.label}`,
      };
    });

  return (
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Staff desk · Walk-in</p>
          <h1 className="staff-page-title">No booking? Issue a stay</h1>
          <p className="staff-lead">
            Fallback when someone arrives without an OTA or phone booking.
            Day-to-day arrivals belong on Arrivals — assign bed, then check in.
          </p>
        </header>

        <section className="staff-panel" aria-labelledby="issue-stay">
          <h2 id="issue-stay" className="staff-title">
            Issue a stay
          </h2>
          <p className="staff-lead">
            Creates a guest + PIN that works at guest access. Survives restarts
            via the demo file store.
          </p>
          <div className="mt-4">
            <StaffIssueStayForm beds={freeBeds} />
          </div>
        </section>

        <div className="mt-8">
          <StaffInvitePanel
            hostelCode={hostel.code || DEMO_HOSTEL_CODE}
            hostelName={hostel.name}
            pendingPin={DEMO_PENDING_PIN}
            fastPathPin={DEMO_STAY_PIN}
          />
        </div>
      </main>
    </StaffPageShell>
  );
}

