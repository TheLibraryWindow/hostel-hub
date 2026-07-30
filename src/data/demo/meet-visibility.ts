/** Stay-scoped Meet visibility (demo, localStorage). */

export type MeetVisibility = "on-people" | "private-stay";

export const MEET_VISIBILITY_LABELS: Record<
  MeetVisibility,
  { title: string; hint: string }
> = {
  "on-people": {
    title: "Visible on People",
    hint: "Your name, photo, and posts can show in the house People feed.",
  },
  "private-stay": {
    title: "Keep my stay private",
    hint: "You won’t appear in People. Reception can still see you on the roster.",
  },
};

const EVENT = "hh-meet-visibility";

function key(travellerId: string) {
  return `hh_meet_visibility_v1_${travellerId}`;
}

export function getMeetVisibility(travellerId: string): MeetVisibility {
  if (typeof window === "undefined") return "on-people";
  try {
    const v = window.localStorage.getItem(key(travellerId));
    return v === "private-stay" ? "private-stay" : "on-people";
  } catch {
    return "on-people";
  }
}

export function isVisibleOnPeople(travellerId: string): boolean {
  return getMeetVisibility(travellerId) === "on-people";
}

export function setMeetVisibility(
  travellerId: string,
  visibility: MeetVisibility,
) {
  window.localStorage.setItem(key(travellerId), visibility);
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { travellerId, visibility } }),
  );
}

export function subscribeMeetVisibility(cb: () => void): () => void {
  const onCustom = () => cb();
  const onStorage = (e: StorageEvent) => {
    if (e.key?.startsWith("hh_meet_visibility_v1_")) cb();
  };
  window.addEventListener(EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}
