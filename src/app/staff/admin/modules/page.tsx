import type { Metadata } from "next";
import { StaffHouseOpsModulesSection } from "@/components/staff/StaffHouseOpsModulesForm";
import { getStaffHostel } from "@/data/demo/staff-store";
import { resolveHouseOpsModules } from "@/lib/house-ops-modules";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin · House ops",
};

export default async function StaffAdminModulesPage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  const modules = resolveHouseOpsModules(hostel);

  return (
    <section className="staff-panel" aria-labelledby="admin-modules">
      <StaffHouseOpsModulesSection modules={modules} />
    </section>
  );
}
