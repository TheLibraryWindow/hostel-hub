import type { Metadata } from "next";
import { StageHostelEmail } from "@/components/demo/StageHostelEmail";

export const metadata: Metadata = {
  title: "Hostel email · Demo",
};

export default function DemoStageEmailPage() {
  return <StageHostelEmail />;
}
