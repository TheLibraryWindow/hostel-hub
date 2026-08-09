/** Client + shared types for the real-app sales walkthrough. */

export const WALKTHROUGH_COOKIE = "hh_walkthrough";
/** Bumped when step list changes so old mid-demo sessions don’t land on the wrong beat. */
export const WALKTHROUGH_STORAGE_KEY = "hh_walkthrough_state_v4";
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
  | "desk-overview"
  | "desk-csv"
  | "desk-assign"
  | "desk-checkin"
  | "desk-guest-file"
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
  | "trip-booking"
  | "needs-bed-booking"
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

/**
 * Sales walkthrough — plain language for hostel owners (not tech jargon).
 * Story: online booking → email → peek at app → desk work → PIN → phone stay.
 */
export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: "booking-com",
    title: "They book a bed online",
    body: "Usually on Booking.com or Hostelworld — not in HostelHub. The booking already exists before they open your app.",
    spotlight: "stage-booking",
    path: () => "/demo/stage/booking",
  },
  {
    id: "hostel-email",
    title: "You email them a welcome link",
    body: "Your hostel sends a simple confirmation with a link to your guest phone page. No secret door code in the email yet.",
    spotlight: "stage-email-cta",
    path: () => "/demo/stage/email",
  },
  {
    id: "trip-welcome",
    title: "They open the link before they arrive",
    body: "They see your hostel name and colours, and a light preview of the trip. Still locked until reception checks them in.",
    spotlight: "trip-hero",
    path: (s) => s.tripPath,
    ensure: ["trip-booking"],
  },
  {
    id: "trip-locked",
    title: "Most of the app stays locked",
    body: "Wi‑Fi, city tips, and meeting other guests wait until someone at the desk says they’re here.",
    spotlight: "trip-locked",
    path: (s) => s.tripPath,
    ensure: ["trip-booking"],
  },
  {
    id: "desk-overview",
    title: "Your reception desk at a glance",
    body: "How full is the hostel tonight? Who still owes money? Who needs a bed? One calm screen for the shift.",
    spotlight: "desk-metrics",
    path: () => "/staff",
    ensure: ["clear-guest", "staff-session"],
  },
  {
    id: "desk-csv",
    title: "Bring today’s bookings in from Cloudbeds",
    body: "Export a spreadsheet from Cloudbeds (or any booking system) and upload it here. No retyping names. Duplicate booking numbers are skipped.",
    spotlight: "arrivals-csv-import",
    path: () => "/staff/arrivals",
    ensure: ["staff-session", "needs-bed-booking"],
  },
  {
    id: "desk-assign",
    title: "Give them a bed",
    body: "New bookings sit in “Needs bed”. Reception picks an empty bunk. Still no phone unlock code yet.",
    spotlight: "arrivals-needs-bed",
    path: () => "/staff/arrivals",
    ensure: ["staff-session", "needs-bed-booking"],
  },
  {
    id: "desk-checkin",
    title: "Check them in → get the PIN",
    body: "When they arrive, tap Check in. HostelHub creates a 6-digit code for their phone. Hand that code to the guest.",
    spotlight: "arrivals-checkin",
    path: () => "/staff/arrivals",
    ensure: ["staff-session", "assign-bed"],
  },
  {
    id: "desk-guest-file",
    title: "Open their guest file",
    body: "Tap a guest to see money owed, desk notes, past visits, and a watchlist warning if they’ve caused trouble before. This is your mini guest history.",
    spotlight: "staff-guests-roster",
    path: () => "/staff/guests",
    ensure: ["staff-session", "check-in"],
  },
  {
    id: "guest-access",
    title: "They unlock with the PIN",
    body: "Guest types your hostel code plus the 6-digit PIN from reception. That’s their key for this stay only.",
    spotlight: "guest-access-form",
    path: (s) =>
      `/guest/access?code=${encodeURIComponent(s.hostelCode)}${
        s.pin ? `&pin=${encodeURIComponent(s.pin)}` : ""
      }`,
    ensure: ["check-in", "clear-guest"],
  },
  {
    id: "guest-house",
    title: "House opens on their phone",
    body: "Wi‑Fi, door codes, checkout — and the balance they still owe. Tap Pay now and they settle from the phone; reception doesn’t chase a card.",
    spotlight: "house-pay",
    path: () => "/guest",
    ensure: ["guest-session"],
  },
  {
    id: "guest-info",
    title: "House guide",
    body: "Rules and “how this hostel works” cards you write once — so staff stop repeating the same answers.",
    spotlight: "guest-info",
    path: () => "/guest/info",
    ensure: ["guest-session"],
  },
  {
    id: "guest-out",
    title: "Out in the city",
    body: "Your recommended places and deals on a map — in your hostel’s look, not a generic city guide.",
    spotlight: "guest-out",
    path: () => "/guest/out",
    ensure: ["guest-session"],
  },
  {
    id: "guest-events",
    title: "What’s on",
    body: "Pub crawls, walking tours, kitchen nights — the same events you add at the desk.",
    spotlight: "guest-events",
    path: () => "/guest/events",
    ensure: ["guest-session"],
  },
  {
    id: "guest-meet",
    title: "People",
    body: "Optional board so guests can find hangouts — without showing which room or bed they’re in.",
    spotlight: "guest-meet",
    path: () => "/guest/meet",
    ensure: ["guest-session"],
  },
  {
    id: "guest-you",
    title: "You",
    body: "Their traveller profile and little rewards for exploring the app during the stay.",
    spotlight: "guest-you",
    path: () => "/guest/you",
    ensure: ["guest-session"],
  },
  {
    id: "guest-end",
    title: "That’s the full stay",
    body: "When they leave, clear the stay on this device. Questions? Use the hostel face chat — or ask reception.",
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
