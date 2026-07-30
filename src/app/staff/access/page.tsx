import type { Metadata } from "next";
import { StaffAccessForm } from "@/components/staff/StaffAccessForm";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { getStaffHostelId } from "@/lib/staff-actions";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Staff access",
};

export default async function StaffAccessPage() {
  const hostelId = await getStaffHostelId();
  if (hostelId) redirect("/staff");

  return (
    <StaffPageShell showNav={false}>
      <main className="staff-ops__main staff-ops__main--narrow">
        <p className="staff-kicker">HostelHub Staff</p>
        <h1 className="staff-page-title">Open the control center</h1>
        <p className="staff-lead">
          Reception ops for guest appearance, house content, and the in-house
          roster — not the guest chapter app.
        </p>
        <StaffAccessForm />
        <p className="mt-8 type-caption">
          Looking for a guest stay?{" "}
          <Link href="/guest/access" className="underline underline-offset-2">
            Guest access
          </Link>
        </p>
      </main>
    </StaffPageShell>
  );
}
