import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "House content",
};

export default function StaffHouseRedirectPage() {
  redirect("/staff/admin/essentials");
}
