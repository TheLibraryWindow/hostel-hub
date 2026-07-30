import type { Metadata } from "next";
import Link from "next/link";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { StaffSetupForm } from "@/components/staff/StaffSetupForm";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getStaffHostelId } from "@/lib/staff-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Hostel setup",
};

export default async function StaffSetupPage() {
  const hostelId = await getStaffHostelId();
  if (!hostelId) redirect("/staff/access");
  const hostel = getStaffHostel(hostelId);
  if (!hostel) redirect("/staff/access");

  return (
    <StaffPageShell hostelName={hostel.name}>
      <main className="staff-ops__main">
        <header className="staff-ops__page-head">
          <p className="staff-kicker">Setup</p>
          <h1 className="staff-page-title">Hostel profile</h1>
          <p className="staff-lead">
            Core details guests need at the desk — name, address, Wi‑Fi, door
            codes, and check-in times. Guest app colours live under{" "}
            <Link href="/staff/appearance" className="underline underline-offset-2">
              Guest app
            </Link>
            .
          </p>
        </header>
        <div className="staff-panel staff-panel--setup">
          <StaffSetupForm hostel={hostel} />
        </div>
      </main>
    </StaffPageShell>
  );
}
