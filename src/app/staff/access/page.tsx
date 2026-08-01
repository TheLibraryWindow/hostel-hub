import type { Metadata } from "next";
import { StaffAccessForm } from "@/components/staff/StaffAccessForm";
import { StaffPageShell } from "@/components/staff/StaffPageShell";
import { getStaffHostelId } from "@/lib/staff-actions";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Reception access",
};

export default async function StaffAccessPage() {
  const hostelId = await getStaffHostelId();
  if (hostelId) redirect("/staff");

  return (
    <StaffPageShell showNav={false}>
      <main className="staff-ops__main staff-ops__main--narrow">
        <p className="staff-kicker">Reception</p>
        <h1 className="staff-page-title">Open the desk</h1>
        <p className="staff-lead">
          Staff desk for day-to-day ops — arrivals, stay PINs and house notices.
          Once inside, Admin holds hostel settings: profile, appearance,
          essentials, House ops modules and guide cards.
        </p>
        <StaffAccessForm />
        <p className="mt-8 type-caption">
          Prefer email staff accounts (Auth.js / Postgres)?{" "}
          <Link href="/staff/sign-in" className="underline underline-offset-2">
            Sign in with email
          </Link>
        </p>
        <p className="mt-3 type-caption">
          Looking for a guest stay?{" "}
          <Link href="/guest/access" className="underline underline-offset-2">
            Guest access
          </Link>
        </p>
      </main>
    </StaffPageShell>
  );
}
