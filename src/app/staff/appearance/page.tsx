import type { Metadata } from "next";
import { StaffAppearanceForm } from "@/components/staff/StaffAppearanceForm";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Guest app appearance",
};

export default async function StaffAppearancePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  return (
    <StaffPageShell hostelName={hostel.name}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Guest app</p>
          <h1 className="staff-page-title">Appearance & interaction</h1>
        </header>
        <StaffAppearanceForm hostelId={hostel.id} />
      </main>
    </StaffPageShell>
  );
}
