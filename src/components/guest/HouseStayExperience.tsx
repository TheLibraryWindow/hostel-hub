"use client";

import { useMemo } from "react";
import { useGuestAppearance } from "@/components/guest/GuestAppearanceProvider";
import { HouseGuide } from "@/components/guest/HouseGuide";
import type { HouseStayData } from "@/components/guest/stay-types";

/** House stay reference — appearance only affects display name (and rewards elsewhere). */
export function HouseStayExperience({
  hostelId,
  stayId,
  data,
}: {
  hostelId: string;
  stayId: string;
  data: HouseStayData;
}) {
  const appearance = useGuestAppearance(hostelId);
  const liveData = useMemo(
    () => ({
      ...data,
      hostelName: appearance.displayName.trim() || data.hostelName,
    }),
    [data, appearance.displayName],
  );

  return <HouseGuide data={liveData} stayId={stayId} />;
}
