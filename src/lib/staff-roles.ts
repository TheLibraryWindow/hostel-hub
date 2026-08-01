/**
 * Demo staff roles for daily hostel runnings.
 * Owner configures; reception runs the desk; housekeeping runs the floor.
 */

import type { HouseOpsModules, SubscriptionTier } from "@/lib/types";
import {
  FULL_HOUSE_OPS_MODULES,
  LEAN_HOUSE_OPS_MODULES,
  normalizeHouseOpsModules,
} from "@/lib/house-ops-modules";

export type StaffRole = "owner" | "reception" | "housekeeping";

export type StaffCapability =
  | "admin"
  | "checkIn"
  | "invite"
  | "roster"
  | "announcements"
  | "handover"
  | "faultTickets"
  | "bedTurns"
  | "lostFound"
  | "guestRequests"
  | "incidentReports"
  | "dailyClose";

const ROLE_CAPS: Record<StaffRole, ReadonlySet<StaffCapability>> = {
  owner: new Set([
    "admin",
    "checkIn",
    "invite",
    "roster",
    "announcements",
    "handover",
    "faultTickets",
    "bedTurns",
    "lostFound",
    "guestRequests",
    "incidentReports",
    "dailyClose",
  ]),
  reception: new Set([
    "checkIn",
    "invite",
    "roster",
    "announcements",
    "handover",
    "faultTickets",
    "bedTurns",
    "lostFound",
    "guestRequests",
    "incidentReports",
    "dailyClose",
  ]),
  housekeeping: new Set(["faultTickets", "bedTurns", "lostFound"]),
};

export const STAFF_ROLE_META: Record<
  StaffRole,
  { label: string; blurb: string }
> = {
  owner: {
    label: "Owner",
    blurb: "Full desk, House ops, and Admin configuration.",
  },
  reception: {
    label: "Reception",
    blurb: "Arrivals, walk-ins, notices, and floor queues — no Admin.",
  },
  housekeeping: {
    label: "Housekeeping",
    blurb: "Bed turns, faults, and lost & found on the floor.",
  },
};

export function isStaffRole(value: string): value is StaffRole {
  return value === "owner" || value === "reception" || value === "housekeeping";
}

export function staffRoleLabel(role: StaffRole): string {
  return STAFF_ROLE_META[role].label;
}

export function hasStaffCapability(
  role: StaffRole,
  capability: StaffCapability,
): boolean {
  return ROLE_CAPS[role].has(capability);
}

/** Desk / House / Admin nav visibility for a role. */
export function staffNavVisibility(role: StaffRole) {
  return {
    desk: role !== "housekeeping",
    arrivals: hasStaffCapability(role, "checkIn"),
    house:
      hasStaffCapability(role, "faultTickets") ||
      hasStaffCapability(role, "bedTurns") ||
      hasStaffCapability(role, "lostFound") ||
      hasStaffCapability(role, "guestRequests") ||
      hasStaffCapability(role, "incidentReports") ||
      hasStaffCapability(role, "dailyClose"),
    invite: hasStaffCapability(role, "invite"),
    guests: hasStaffCapability(role, "roster"),
    events: hasStaffCapability(role, "announcements"),
    admin: hasStaffCapability(role, "admin"),
  };
}

/** Default landing path after sign-in. */
export function staffHomePath(role: StaffRole): string {
  return role === "housekeeping" ? "/staff/house" : "/staff";
}

/**
 * Day-one House ops defaults by subscription tier.
 * Starter = lean desk glue; Growth = floor queues; Pro = full ops + roles.
 */
export function defaultHouseOpsModulesForTier(
  tier: SubscriptionTier,
): HouseOpsModules {
  if (tier === "starter") {
    return { ...LEAN_HOUSE_OPS_MODULES };
  }
  if (tier === "growth") {
    return normalizeHouseOpsModules({
      ...LEAN_HOUSE_OPS_MODULES,
      bedTurns: true,
      lostFound: true,
      guestRequests: true,
      guestRequestApproval: true,
    });
  }
  return { ...FULL_HOUSE_OPS_MODULES };
}
