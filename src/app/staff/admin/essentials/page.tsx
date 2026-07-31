import type { Metadata } from "next";
import { HouseContentForm } from "@/components/staff/StaffForms";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin · Essentials",
};

export default async function StaffAdminEssentialsPage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  return (
    <section className="staff-panel" aria-labelledby="admin-essentials">
      <StaffHeadingWithInfo
        id="admin-essentials"
        title="Stay essentials"
        info="Wi‑Fi, door codes, emergency/exit, hours and facility notes feed the guest House check-in card. Demo edits stay in memory until the server restarts."
      />
      <div className="mt-5">
        <HouseContentForm hostel={hostel} />
      </div>
    </section>
  );
}
