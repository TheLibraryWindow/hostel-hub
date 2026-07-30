"use client";

import { useGuestAppearance } from "@/components/guest/GuestAppearanceProvider";
import { HostelDisplayName } from "@/components/guest/HostelDisplayName";
import { StatusChip } from "@/components/ui/StatusChip";

export function HouseAsideHeader({
  hostelId,
  fallbackName,
  neighbourhood,
  greeting,
  firstName,
  nights,
}: {
  hostelId: string;
  fallbackName: string;
  neighbourhood: string;
  greeting: string;
  firstName: string;
  nights: number;
}) {
  return (
    <header className="animate-fade-rise">
      <div className="flex flex-wrap items-center gap-2">
        <p className="type-label text-text-muted">House</p>
        <StatusChip tone="success">Checked in</StatusChip>
      </div>
      <h1 className="mt-2 type-page">
        {greeting}, {firstName}.
      </h1>
      <p className="mt-2 type-body text-text-secondary">
        <HostelDisplayName hostelId={hostelId} fallback={fallbackName} /> ·{" "}
        {neighbourhood}
        {nights === 0
          ? " · check-out today"
          : ` · ${nights} night${nights === 1 ? "" : "s"} left`}
      </p>
    </header>
  );
}

export function HouseStageHint({ hostelId }: { hostelId: string }) {
  const { bubblesEnabled } = useGuestAppearance(hostelId);
  return (
    <p className="mb-3 type-label text-text-muted">
      {bubblesEnabled
        ? "Your room · tap to release · drag back to close"
        : "Your room · expand a section for details"}
    </p>
  );
}
