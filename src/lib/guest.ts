import {
  events,
  getStayBundle,
  recommendations,
} from "@/data/demo/seed";
import { getLiveAnnouncements, getLiveHostel } from "@/data/demo/staff-store";
import type {
  GuestHomeModel,
  OutDeal,
  OutDealKind,
  WeatherSnapshot,
} from "@/lib/types";

const DEAL_KIND_LABEL: Record<OutDealKind, string> = {
  "house-deal": "House deal",
  "scouted-night": "Scouted night",
  "partner-offer": "Partner offer",
};

/** Guest-facing badge for a scouted / negotiated Out offer. */
export function dealKindLabel(kind: OutDealKind): string {
  return DEAL_KIND_LABEL[kind];
}

/** Primary + optional “Example deal” chip copy for honest demo labelling. */
export function dealBadgeLabels(deal: OutDeal): string[] {
  const labels = [dealKindLabel(deal.kind)];
  if (deal.isExample) labels.push("Example deal");
  return labels;
}

export const GUEST_SESSION_COOKIE = "hh_guest_stay";
export const STAFF_SESSION_COOKIE = "hh_staff_hostel";

/** Guest Info route; optional card id deep-links to a guide card. */
export function guestInfoHref(cardId?: string | null): string {
  const id = cardId?.trim();
  if (!id) return "/guest/info";
  return `/guest/info?card=${encodeURIComponent(id)}`;
}

export function greetingForHour(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function nightsRemaining(checkOutIso: string, now = new Date()): number {
  const checkout = new Date(checkOutIso);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfCheckout = new Date(checkout);
  startOfCheckout.setHours(0, 0, 0, 0);
  const diff = Math.ceil(
    (startOfCheckout.getTime() - startOfToday.getTime()) / (1000 * 60 * 60 * 24),
  );
  return Math.max(0, diff);
}

export function formatTime(iso: string, timeZone = "Europe/Madrid"): string {
  return new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function formatDayTime(iso: string, timeZone = "Europe/Madrid"): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
  }).format(new Date(iso));
}

export function formatStayDate(iso: string, timeZone = "Europe/Madrid"): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  }).format(new Date(iso));
}

export function formatRelativeTime(iso: string, now = new Date()): string {
  const diffMs = now.getTime() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export function mapsSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}

export function formatPrice(amount: number, currency: string): string {
  if (amount === 0) return "Free";
  return new Intl.NumberFormat("en-GB", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** True when the event starts on the same local calendar day as `now` (demo “today”). */
export function isSameLocalDay(iso: string, now = new Date()): boolean {
  const d = new Date(iso);
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

/** Friday noon through Sunday night of the current / imminent weekend (local time). */
export function isThisWeekend(iso: string, now = new Date()): boolean {
  const eventDate = new Date(iso);
  const day = now.getDay(); // 0 Sun … 6 Sat
  const friday = new Date(now);
  if (day === 6) friday.setDate(now.getDate() - 1);
  else if (day === 0) friday.setDate(now.getDate() - 2);
  else friday.setDate(now.getDate() + (5 - day));
  friday.setHours(12, 0, 0, 0);
  const sundayEnd = new Date(friday);
  sundayEnd.setDate(friday.getDate() + 2);
  sundayEnd.setHours(23, 59, 59, 999);
  return eventDate >= friday && eventDate <= sundayEnd;
}

export function demoWeather(): WeatherSnapshot {
  return {
    label: "Madrid",
    temperatureC: 28,
    condition: "Clear and warm",
    isDemo: true,
  };
}

export function buildGuestHome(stayId: string): GuestHomeModel | null {
  const bundle = getStayBundle(stayId);
  if (!bundle) return null;

  const { stay, traveller, room, bed } = bundle;
  const hostel = getLiveHostel(stay.hostelId) ?? bundle.hostel;
  const now = new Date();

  const announcement = getLiveAnnouncements(hostel.id, now)[0] ?? null;

  const nextEvent =
    events
      .filter((e) => e.hostelId === hostel.id && new Date(e.startsAt) >= now)
      .sort(
        (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
      )[0] ?? null;

  const featuredRecommendation =
    recommendations.find((r) => r.hostelId === hostel.id && r.featured) ??
    recommendations.find((r) => r.hostelId === hostel.id) ??
    null;

  return {
    stay,
    traveller,
    hostel,
    room,
    bed,
    announcement,
    nextEvent,
    featuredRecommendation,
    weather: demoWeather(),
    nightsRemaining: nightsRemaining(stay.checkOut),
    greeting: greetingForHour(),
  };
}
