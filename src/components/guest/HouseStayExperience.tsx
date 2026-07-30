"use client";

import { useMemo } from "react";
import { useGuestAppearance } from "@/components/guest/GuestAppearanceProvider";
import { ClassicStayPanel } from "@/components/guest/ClassicStayPanel";
import { ExpandedRoomCard } from "@/components/guest/ExpandedRoomCard";
import type { StayOrbitData } from "@/components/guest/StayOrbit";

/** Picks bubble stage vs classic accordion from staff appearance settings. */
export function HouseStayExperience({
  hostelId,
  stayId,
  data,
}: {
  hostelId: string;
  stayId: string;
  data: StayOrbitData;
}) {
  const appearance = useGuestAppearance(hostelId);
  const liveData = useMemo(
    () => ({
      ...data,
      hostelName: appearance.displayName.trim() || data.hostelName,
    }),
    [data, appearance.displayName],
  );

  if (!appearance.bubblesEnabled) {
    return <ClassicStayPanel data={liveData} />;
  }
  return <ExpandedRoomCard data={liveData} stayId={stayId} />;
}
