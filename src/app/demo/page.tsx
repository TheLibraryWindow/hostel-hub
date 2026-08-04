import type { Metadata } from "next";
import { SalesPitchTheater } from "@/components/demo/SalesPitchTheater";

export const metadata: Metadata = {
  title: "Demo · HostelHub",
};

/** Full-screen slideshow: booking → email → trip → desk PIN → unlock. */
export default function SalesDemoPage() {
  return (
    <div className="pitch-page min-h-full">
      <SalesPitchTheater />
    </div>
  );
}
