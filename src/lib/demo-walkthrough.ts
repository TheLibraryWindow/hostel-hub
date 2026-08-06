/** Client + shared types for the real-app sales walkthrough. */

export const WALKTHROUGH_COOKIE = "hh_walkthrough";
export const WALKTHROUGH_STORAGE_KEY = "hh_walkthrough_state_v2";
/** Stage CTAs (e.g. “Open our guest app”) dispatch this to advance like Next. */
export const WALKTHROUGH_ADVANCE_EVENT = "hh-walkthrough-advance";
/** Session-persisted coach drag offset `{ x, y }` in CSS pixels. */
export const WALKTHROUGH_COACH_OFFSET_KEY = "hh_walkthrough_coach_offset_v1";

export type WalkthroughState = {
  stepIndex: number;
  tripToken: string;
  tripPath: string;
  reservationId: string;
  guestName: string;
  hostelCode: string;
  pin: string;
};

export type WalkthroughStepId =
  | "booking-com"
  | "hostel-email"
  | "trip-welcome"
  | "trip-locked"
  | "desk-assign"
  | "desk-checkin"
  | "guest-access"
  | "guest-house"
  | "guest-info"
  | "guest-out"
  | "guest-events"
  | "guest-meet"
  | "guest-you"
  | "guest-end";

export type WalkthroughEnsure =
  | "staff-session"
  | "assign-bed"
  | "check-in"
  | "guest-session"
  | "clear-guest";

export type WalkthroughStep = {
  id: WalkthroughStepId;
  title: string;
  body: string;
  /** `data-tour` attribute value to spotlight; omit for full-page dim. */
  spotlight?: string;
  /** Build the live app (or stage) path for this beat. */
  path: (state: WalkthroughState) => string;
  /** Side effects to run when entering this step (before navigation). */
  ensure?: WalkthroughEnsure[];
};

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: "booking-com",
    title: "They book on Booking.com",
    body: "OTA confirmation — not HostelHub. The stay exists before they open your app.",
    spotlight: "stage-booking",
    path: () => "/demo/stage/booking",
  },
  {
    id: "hostel-email",
    title: "Your hostel emails them",
    body: "From Garden Hostel — a link to your guest app. No PIN in the email.",
    spotlight: "stage-email-cta",
    path: () => "/demo/stage/email",
  },
  {
    id: "trip-welcome",
    title: "They open your app",
    body: "Your colours, your name, trip essentials — still no PIN until check-in.",
    spotlight: "trip-hero",
    path: (s) => s.tripPath,
  },
  {
    id: "trip-locked",
    title: "Chapters stay locked",
    body: "Wi‑Fi, Out, and People wait until reception checks them in.",
    spotlight: "trip-locked",
    path: (s) => s.tripPath,
  },
  {
    id: "desk-assign",
    title: "Assign a bed",
    body: "The booking lands on Arrivals. Reception picks a bed — still no PIN.",
    spotlight: "arrivals-needs-bed",
    path: () => "/staff/arrivals",
    ensure: ["clear-guest", "staff-session"],
  },
  {
    id: "desk-checkin",
    title: "Check-in grants the PIN",
    body: "Reception taps Check in — only then does HostelHub mint the stay PIN.",
    spotlight: "arrivals-checkin",
    path: () => "/staff/arrivals",
    ensure: ["staff-session", "assign-bed"],
  },
  {
    id: "guest-access",
    title: "Unlock the stay",
    body: "They enter the hostel code and the PIN from reception.",
    spotlight: "guest-access-form",
    path: (s) =>
      `/guest/access?code=${encodeURIComponent(s.hostelCode)}${
        s.pin ? `&pin=${encodeURIComponent(s.pin)}` : ""
      }`,
    ensure: ["check-in", "clear-guest"],
  },
  {
    id: "guest-house",
    title: "House unlocks",
    body: "Wi‑Fi, doors, checkout time — the stay essentials on their phone.",
    spotlight: "house-checkin",
    path: () => "/guest",
    ensure: ["guest-session"],
  },
  {
    id: "guest-info",
    title: "House guide",
    body: "Your house rules and how-it-works cards — written once, always on hand.",
    spotlight: "guest-info",
    path: () => "/guest/info",
    ensure: ["guest-session"],
  },
  {
    id: "guest-out",
    title: "Out in the city",
    body: "Map, places, and deals you publish — in your hostel’s look.",
    spotlight: "guest-out",
    path: () => "/guest/out",
    ensure: ["guest-session"],
  },
  {
    id: "guest-events",
    title: "What’s on",
    body: "Happenings and calendar — the same events you manage at the desk.",
    spotlight: "guest-events",
    path: () => "/guest/events",
    ensure: ["guest-session"],
  },
  {
    id: "guest-meet",
    title: "People",
    body: "Optional social layer for guests who want to meet others in the house.",
    spotlight: "guest-meet",
    path: () => "/guest/meet",
    ensure: ["guest-session"],
  },
  {
    id: "guest-you",
    title: "You",
    body: "Traveller profile and rewards for this stay.",
    spotlight: "guest-you",
    path: () => "/guest/you",
    ensure: ["guest-session"],
  },
  {
    id: "guest-end",
    title: "Any questions?",
    body: "That’s the stay — clear the device when they leave. Chat with the hostel face if anything’s unclear.",
    spotlight: "guest-clear-stay",
    path: () => "/guest/you",
    ensure: ["guest-session"],
  },
];

export function walkthroughStepCount() {
  return WALKTHROUGH_STEPS.length;
}

export function readWalkthroughCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((c) => c.trim().startsWith(`${WALKTHROUGH_COOKIE}=1`));
}

export function writeWalkthroughCookie(active: boolean) {
  if (typeof document === "undefined") return;
  if (active) {
    document.cookie = `${WALKTHROUGH_COOKIE}=1; Path=/; Max-Age=${60 * 60 * 6}; SameSite=Lax`;
  } else {
    document.cookie = `${WALKTHROUGH_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  }
}

export function loadWalkthroughState(): WalkthroughState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(WALKTHROUGH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WalkthroughState;
    if (
      typeof parsed.stepIndex !== "number" ||
      !parsed.tripToken ||
      !parsed.reservationId
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveWalkthroughState(state: WalkthroughState) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(WALKTHROUGH_STORAGE_KEY, JSON.stringify(state));
  writeWalkthroughCookie(true);
  document.documentElement.classList.add("walkthrough-active");
}

export function clearWalkthroughClient() {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(WALKTHROUGH_STORAGE_KEY);
  window.sessionStorage.removeItem(WALKTHROUGH_COACH_OFFSET_KEY);
  writeWalkthroughCookie(false);
  document.documentElement.classList.remove("walkthrough-active");
}
