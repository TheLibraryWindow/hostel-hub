import { StaffAdminShell } from "@/components/staff/StaffAdminShell";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { getStaffHostel } from "@/data/demo/staff-store";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability, staffHomePath } from "@/lib/staff-roles";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function StaffAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getStaffSession();
  if (!session) redirect("/staff/access");
  if (!hasStaffCapability(session.role, "admin")) {
    redirect(staffHomePath(session.role));
  }
  const hostel = getStaffHostel(session.hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));

  return (
    <StaffPageShell
      hostelName={hostel.name}
      showHouseNav={showHouseNav}
      staffRole={session.role}
    >
      <main className="staff-ops__main">
        <StaffAdminShell>{children}</StaffAdminShell>
      </main>
    </StaffPageShell>
  );
}
