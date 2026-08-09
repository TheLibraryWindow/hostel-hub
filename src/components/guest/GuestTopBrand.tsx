"use client";

import { BrandMark } from "@/components/BrandMark";
import { useHostelDisplayName } from "@/components/guest/GuestAppearanceProvider";

/** Mobile top-left hostel brand (hidden on desktop where the rail shows it). */
export function GuestTopBrand({
  hostelId,
  fallbackName,
  className = "guest-top-brand",
}: {
  hostelId: string;
  fallbackName: string;
  className?: string;
}) {
  const name = useHostelDisplayName(hostelId, fallbackName);
  return (
    <div className={className}>
      <BrandMark label={name} href="/guest" homeLabel={`${name} home`} />
    </div>
  );
}
