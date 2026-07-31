import type { Hostel, HouseOpsModules } from "@/lib/types";

/** Garden demo — full House ops story on by default. */
export const FULL_HOUSE_OPS_MODULES: HouseOpsModules = {
  shiftHandover: true,
  faultTickets: true,
  bedTurns: true,
  lostFound: true,
  guestRequests: true,
  incidentReports: true,
  dailyClose: true,
  guestReportIssues: true,
  guestRequestApproval: true,
};

/**
 * Blank hostel template — lean starter: handover + fault tickets (+ guest report).
 * Bed turns, lost & found, guest requests, incidents, and daily close stay off.
 */
export const LEAN_HOUSE_OPS_MODULES: HouseOpsModules = {
  shiftHandover: true,
  faultTickets: true,
  bedTurns: false,
  lostFound: false,
  guestRequests: false,
  incidentReports: false,
  dailyClose: false,
  guestReportIssues: true,
  guestRequestApproval: false,
};

/** Merge stored config with full defaults; nest dependents under parents. */
export function resolveHouseOpsModules(
  hostel: Pick<Hostel, "houseOpsModules"> | null | undefined,
): HouseOpsModules {
  const raw = { ...FULL_HOUSE_OPS_MODULES, ...hostel?.houseOpsModules };
  return normalizeHouseOpsModules(raw);
}

/** Enforce parent/child rules after Admin save or partial patches. */
export function normalizeHouseOpsModules(
  input: Partial<HouseOpsModules>,
): HouseOpsModules {
  const faultTickets = Boolean(input.faultTickets);
  const guestRequests = Boolean(input.guestRequests);
  return {
    shiftHandover: Boolean(input.shiftHandover),
    faultTickets,
    bedTurns: Boolean(input.bedTurns),
    lostFound: Boolean(input.lostFound),
    guestRequests,
    incidentReports: Boolean(input.incidentReports),
    dailyClose: Boolean(input.dailyClose),
    guestReportIssues: faultTickets && Boolean(input.guestReportIssues),
    guestRequestApproval: guestRequests && Boolean(input.guestRequestApproval),
  };
}

/** Floor queues on `/staff/house` (handover lives on the desk). */
export function hasHouseFloorModules(modules: HouseOpsModules): boolean {
  return (
    modules.faultTickets ||
    modules.bedTurns ||
    modules.lostFound ||
    modules.guestRequests ||
    modules.incidentReports ||
    modules.dailyClose
  );
}

export function isGuestReportingEnabled(modules: HouseOpsModules): boolean {
  return modules.faultTickets && modules.guestReportIssues;
}

/** Guest House request form — module on; approval flag enables pending flow. */
export function isGuestRequestSubmitEnabled(modules: HouseOpsModules): boolean {
  return modules.guestRequests && modules.guestRequestApproval;
}

export const HOUSE_OPS_MODULE_META = [
  {
    key: "shiftHandover" as const,
    label: "Shift handover",
    blurb: "Desk running book for night→day notes.",
  },
  {
    key: "faultTickets" as const,
    label: "Fault / repair tickets",
    blurb: "Maintenance queue on House ops.",
  },
  {
    key: "bedTurns" as const,
    label: "Bed / room turns",
    blurb: "Dirty → cleaning → ready from departures.",
  },
  {
    key: "lostFound" as const,
    label: "Lost & found",
    blurb: "Log items until claimed or disposed.",
  },
  {
    key: "guestRequests" as const,
    label: "Guest request queue",
    blurb: "Late checkout, room moves, towels, and similar.",
  },
  {
    key: "incidentReports" as const,
    label: "Incident reports",
    blurb: "Staff-only log for injury, theft, conflict, medical.",
  },
  {
    key: "dailyClose" as const,
    label: "End-of-day close",
    blurb: "Save a dated snapshot of occupancy and open queues.",
  },
] as const;
