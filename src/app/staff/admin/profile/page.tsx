import type { Metadata } from "next";
import { StaffGardenResetForm } from "@/components/staff/StaffGardenResetForm";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { StaffIdentityForm } from "@/components/staff/StaffSetupForm";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getStaffHostelId, getStaffSession } from "@/lib/staff-actions";
import { hasStaffCapability } from "@/lib/staff-roles";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Admin · Profile",
};

export default async function StaffAdminProfilePage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");
  const session = await getStaffSession();
  const canReset =
    session &&
    hasStaffCapability(session.role, "admin") &&
    hostel.id === "hst_garden_mad";

  return (
    <>
      <section className="staff-panel staff-panel--setup" aria-labelledby="admin-profile">
        <StaffHeadingWithInfo
          id="admin-profile"
          title="Hostel profile"
          info="Official name, address and short description. Guest-facing colours and display name are under Appearance; Wi‑Fi and door codes are under Essentials."
        />
        <div className="mt-5">
          <StaffIdentityForm hostel={hostel} />
        </div>
      </section>
      {canReset ? (
        <section
          className="staff-panel staff-panel--setup mt-6"
          aria-labelledby="admin-demo-reset"
        >
          <StaffHeadingWithInfo
            id="admin-demo-reset"
            title="Demo reset"
            info="Cold-pitch helper — restores The Garden Hostel sample stays and arrivals so you can rehearse without a fresh machine."
          />
          <div className="mt-5">
            <StaffGardenResetForm />
          </div>
        </section>
      ) : null}
    </>
  );
}
