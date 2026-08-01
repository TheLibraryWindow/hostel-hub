export const STAFF_NAV = [
  {
    href: "/staff",
    label: "Desk",
    id: "overview" as const,
    group: "desk" as const,
    match: (p: string) => p === "/staff",
  },
  {
    href: "/staff/arrivals",
    label: "Arrivals",
    id: "arrivals" as const,
    group: "desk" as const,
    match: (p: string) => p.startsWith("/staff/arrivals"),
  },
  {
    href: "/staff/house",
    label: "House",
    id: "house" as const,
    group: "desk" as const,
    match: (p: string) => p.startsWith("/staff/house"),
  },
  {
    href: "/staff/guests",
    label: "Guests",
    id: "guests" as const,
    group: "desk" as const,
    match: (p: string) => p.startsWith("/staff/guests"),
  },
  {
    href: "/staff/events",
    label: "Events",
    id: "events" as const,
    group: "desk" as const,
    match: (p: string) => p.startsWith("/staff/events"),
  },
  {
    href: "/staff/invite",
    label: "Walk-in",
    id: "invite" as const,
    group: "desk" as const,
    match: (p: string) => p.startsWith("/staff/invite"),
  },
  {
    href: "/staff/admin",
    label: "Admin",
    id: "admin" as const,
    group: "admin" as const,
    match: (p: string) => p.startsWith("/staff/admin"),
  },
] as const;

export type StaffNavId = (typeof STAFF_NAV)[number]["id"];

export const STAFF_DESK_NAV = STAFF_NAV.filter((item) => item.group === "desk");
export const STAFF_ADMIN_NAV = STAFF_NAV.filter((item) => item.group === "admin");

/** Editorial sections inside Admin — configuration, not day-to-day ops. */
export const STAFF_ADMIN_SECTIONS = [
  {
    href: "/staff/admin/profile",
    label: "Profile",
    id: "profile" as const,
    blurb: "Hostel name & identity",
    match: (p: string) =>
      p === "/staff/admin" || p.startsWith("/staff/admin/profile"),
  },
  {
    href: "/staff/admin/appearance",
    label: "Appearance",
    id: "appearance" as const,
    blurb: "Colours, display name & guest layout",
    match: (p: string) => p.startsWith("/staff/admin/appearance"),
  },
  {
    href: "/staff/admin/essentials",
    label: "Essentials",
    id: "essentials" as const,
    blurb: "Wi‑Fi, doors & hours",
    match: (p: string) => p.startsWith("/staff/admin/essentials"),
  },
  {
    href: "/staff/admin/modules",
    label: "House ops",
    id: "modules" as const,
    blurb: "Which desk & guest queues are on",
    match: (p: string) => p.startsWith("/staff/admin/modules"),
  },
  {
    href: "/staff/admin/guide",
    label: "Guide",
    id: "guide" as const,
    blurb: "Info cards & house guide",
    match: (p: string) => p.startsWith("/staff/admin/guide"),
  },
] as const;

export type StaffAdminSectionId = (typeof STAFF_ADMIN_SECTIONS)[number]["id"];
