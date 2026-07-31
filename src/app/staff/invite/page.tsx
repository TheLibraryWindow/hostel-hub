import type { Metadata } from "next";
import { StaffInvitePanel } from "@/components/staff/StaffInvitePanel";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import {
  DEMO_HOSTEL_CODE,
  DEMO_PENDING_PIN,
  DEMO_STAY_PIN,
} from "@/data/demo/credentials";
import { getStaffHostel } from "@/data/demo/staff-store";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Invite guests",
};

export default async function StaffInvitePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));

  return (
    <StaffPageShell hostelName={hostel.name} showHouseNav={showHouseNav}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Staff desk · Invite</p>
          <h1 className="staff-page-title">Get guests in under 30 seconds</h1>
          <p className="staff-lead">
            Show the QR or short link at reception, then hand a stay PIN. Pending
            arrivals unlock fully after you tap Check in on Guests.
          </p>
        </header>
        <StaffInvitePanel
          hostelCode={hostel.code || DEMO_HOSTEL_CODE}
          hostelName={hostel.name}
          pendingPin={DEMO_PENDING_PIN}
          fastPathPin={DEMO_STAY_PIN}
        />
      </main>
    </StaffPageShell>
  );
}
