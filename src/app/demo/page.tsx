import type { Metadata } from "next";
import { AppWalkthrough } from "@/components/demo/AppWalkthrough";

export const metadata: Metadata = {
  title: "Demo · HostelHub",
};

/** Seeds a booking and walks the live guest journey with coach cards. */
export default function SalesDemoPage() {
  return <AppWalkthrough />;
}
