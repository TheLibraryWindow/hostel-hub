"use client";

import { useHostelDisplayName } from "@/components/guest/GuestAppearanceProvider";

export function HostelDisplayName({
  hostelId,
  fallback,
  as: Tag = "span",
  className,
}: {
  hostelId: string;
  fallback: string;
  as?: "span" | "h2" | "p";
  className?: string;
}) {
  const name = useHostelDisplayName(hostelId, fallback);
  return <Tag className={className}>{name}</Tag>;
}
