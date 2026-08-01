/**
 * Server-only guest home builder — touches the live-db-backed stores.
 * Kept separate from `@/lib/guest` (pure formatting helpers) so client
 * components can import that module without pulling in `node:fs`.
 */
import { getStayBundle, recommendations } from "@/data/demo/seed";
import { listEventsForHostel } from "@/data/demo/event-store";
import { getLiveAnnouncements, getLiveHostel } from "@/data/demo/staff-store";
import { greetingForHour, nightsRemaining } from "@/lib/guest";
import type { GuestHomeModel, WeatherSnapshot } from "@/lib/types";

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
    listEventsForHostel(hostel.id).find((e) => new Date(e.startsAt) >= now) ??
    null;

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
