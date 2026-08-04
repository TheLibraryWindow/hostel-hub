import type { Metadata } from "next";
import { StageBookingCom } from "@/components/demo/StageBookingCom";

export const metadata: Metadata = {
  title: "Booking confirmation · Demo",
};

export default function DemoStageBookingPage() {
  return <StageBookingCom />;
}
