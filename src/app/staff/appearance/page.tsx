import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Guest app appearance",
};

export default function StaffAppearanceRedirectPage() {
  redirect("/staff/admin/appearance");
}
