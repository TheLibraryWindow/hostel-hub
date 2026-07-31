import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Hostel setup",
};

export default function StaffSetupRedirectPage() {
  redirect("/staff/admin/profile");
}
