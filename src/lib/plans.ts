/**
 * Demo subscription tiers — shared by landing pricing and Out feature gating.
 * Scouted nights & negotiated venue deals are a Pro (top-tier) benefit.
 */

import type { SubscriptionTier } from "@/lib/types";

export type { SubscriptionTier };

export const DEFAULT_SUBSCRIPTION_TIER: SubscriptionTier = "starter";

export function normalizeSubscriptionTier(
  tier: SubscriptionTier | undefined | null,
): SubscriptionTier {
  if (tier === "starter" || tier === "growth" || tier === "pro") return tier;
  return DEFAULT_SUBSCRIPTION_TIER;
}

/** Curated scouted nights / venue deals — Pro only. */
export function hasScoutedDeals(
  tier: SubscriptionTier | undefined | null,
): boolean {
  return normalizeSubscriptionTier(tier) === "pro";
}

export function subscriptionTierLabel(tier: SubscriptionTier): string {
  switch (tier) {
    case "starter":
      return "Starter";
    case "growth":
      return "Growth";
    case "pro":
      return "Pro";
  }
}

/** Landing pricing cards — keep in sync with feature gating above. */
export const LANDING_PLANS = [
  {
    id: "starter" as const,
    name: "Starter",
    price: "€29",
    cadence: "/ month",
    blurb: "Guest arrival pack and lean desk glue.",
    points: [
      "Guest PIN / invite access",
      "Stay essentials & house guide",
      "Announcements",
      "Shift handover & fault tickets",
      "Reception overview",
    ],
    featured: false,
  },
  {
    id: "growth" as const,
    name: "Growth",
    price: "€69",
    cadence: "/ month",
    blurb: "Daily house runnings for the whole shift.",
    points: [
      "Everything in Starter",
      "Bed turns & lost & found",
      "Guest request queue",
      "People / community board",
      "Richer events on Out",
    ],
    featured: true,
  },
  {
    id: "pro" as const,
    name: "Pro",
    price: "€129",
    cadence: "/ month",
    blurb: "Full house ops, roles, and scouted nights.",
    points: [
      "Everything in Growth",
      "Incident reports & end-of-day close",
      "Staff roles (owner / reception / HK)",
      "Scouted nights & venue deals",
      "Custom branding",
    ],
    featured: false,
  },
] as const;
