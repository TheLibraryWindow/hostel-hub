import type { Room } from "@/lib/types";

/** Free bed option with optional inventory type for Arrivals matching. */
export type FreeBedOption = {
  bedId: string;
  label: string;
  roomId?: string;
  roomName?: string;
  roomType?: Room["type"];
};

/**
 * Map OTA / manual room-type labels to inventory Room.type values.
 * Returns null when any free bed is fine.
 */
export function preferredRoomTypes(
  roomTypeLabel: string,
): Room["type"][] | null {
  const t = roomTypeLabel.trim().toLowerCase();
  if (!t || t === "any bed" || t === "any") return null;
  if (t.includes("accessible")) return ["accessible"];
  if (t.includes("female")) return ["female-dorm"];
  if (
    t.includes("private") ||
    t.includes("twin") ||
    t.includes("double") ||
    t.includes("ensuite") ||
    t.includes("en-suite")
  ) {
    return ["private"];
  }
  if (t.includes("dorm") || t.includes("mixed") || t.includes("shared")) {
    return ["mixed-dorm", "dorm", "female-dorm"];
  }
  return null;
}

/** Prefer matching room types; fall back to all free beds if none match. */
export function bedsForRoomRequest(
  beds: FreeBedOption[],
  roomTypeLabel: string,
): FreeBedOption[] {
  const preferred = preferredRoomTypes(roomTypeLabel);
  if (!preferred) return beds;
  const typed = beds.filter(
    (b) => b.roomType && preferred.includes(b.roomType),
  );
  return typed.length > 0 ? typed : beds;
}
