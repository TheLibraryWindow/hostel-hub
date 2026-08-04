import type { Metadata } from "next";
import { StaffAppearanceForm } from "@/components/staff/StaffAppearanceForm";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { resolveWheelSlices } from "@/lib/wheel-config";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin · Appearance",
};

export default async function StaffAdminAppearancePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  return (
    <div>
      <header className="staff-admin__section-head">
        <StaffHeadingWithInfo
          title="Appearance & layout"
          as="h2"
          titleClassName="staff-title"
          info="Colours, guest display name, and what guests see on House and You. Changes apply instantly in this demo."
        />
      </header>
      <StaffAppearanceForm
        hostelId={hostel.id}
        wheelSlices={resolveWheelSlices(hostel)}
      />
    </div>
  );
}
