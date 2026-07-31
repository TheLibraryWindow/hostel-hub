import { StaffAdminShell } from "@/components/staff/StaffAdminShell";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { getStaffHostel } from "@/data/demo/staff-store";
import { hasHouseFloorModules, resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

export default async function StaffAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const showHouseNav = hasHouseFloorModules(resolveHouseOpsModules(hostel));

  return (
    <StaffPageShell hostelName={hostel.name} showHouseNav={showHouseNav}>
      <main className="staff-ops__main">
        <StaffAdminShell>{children}</StaffAdminShell>
      </main>
    </StaffPageShell>
  );
}
