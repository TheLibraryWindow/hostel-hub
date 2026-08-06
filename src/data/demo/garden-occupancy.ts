import { DEMO_PENDING_PIN, DEMO_STAY_PIN } from "@/data/demo/credentials";
import type { Bed, Room, Stay, Traveller } from "@/lib/types";

const HOSTEL = "hst_garden_mad";

function isoDaysFromNow(days: number, hour = 14): string {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

/** Multi-room inventory for The Garden Hostel Madrid demo. */
export const gardenRooms: Room[] = [
  { id: "rm_garden_d4", hostelId: HOSTEL, name: "Courtyard Dorm 4", type: "mixed-dorm" },
  { id: "rm_garden_d6", hostelId: HOSTEL, name: "Courtyard Dorm 6", type: "mixed-dorm" },
  { id: "rm_garden_f8", hostelId: HOSTEL, name: "Quiet Dorm 8", type: "female-dorm" },
  { id: "rm_garden_t12", hostelId: HOSTEL, name: "Twin 12", type: "private" },
  { id: "rm_garden_d14", hostelId: HOSTEL, name: "Double 14", type: "private" },
  { id: "rm_garden_a1", hostelId: HOSTEL, name: "Accessible Twin 1", type: "accessible" },
];

function dormBeds(roomId: string, count: number): Bed[] {
  return Array.from({ length: count }, (_, i) => {
    const n = i + 1;
    const tier = n % 2 === 1 ? "lower" : "upper";
    return {
      id: `bed_${roomId}_${n}`,
      roomId,
      label: `Bed ${n} (${tier})`,
    };
  });
}

export const gardenBeds: Bed[] = [
  ...dormBeds("rm_garden_d4", 8),
  ...dormBeds("rm_garden_d6", 6),
  ...dormBeds("rm_garden_f8", 8),
  { id: "bed_rm_garden_t12_1", roomId: "rm_garden_t12", label: "Bed A" },
  { id: "bed_rm_garden_t12_2", roomId: "rm_garden_t12", label: "Bed B" },
  { id: "bed_rm_garden_d14_1", roomId: "rm_garden_d14", label: "Double bed" },
  { id: "bed_rm_garden_d14_2", roomId: "rm_garden_d14", label: "Daybed" },
  { id: "bed_rm_garden_a1_1", roomId: "rm_garden_a1", label: "Bed 1" },
  { id: "bed_rm_garden_a1_2", roomId: "rm_garden_a1", label: "Bed 2" },
  // Vacant inventory (no stay assigned) so staff roster shows empty beds
  { id: "bed_rm_garden_d4_9", roomId: "rm_garden_d4", label: "Bed 9 (lower)" },
  { id: "bed_rm_garden_d4_10", roomId: "rm_garden_d4", label: "Bed 10 (upper)" },
  { id: "bed_rm_garden_d6_7", roomId: "rm_garden_d6", label: "Bed 7 (lower)" },
  { id: "bed_rm_garden_f8_9", roomId: "rm_garden_f8", label: "Bed 9 (lower)" },
];

const AVATARS = [
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c17226555e?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=200&q=80",
  "https://images.unsplash.com/photo-1463453091185-61582044d556?auto=format&fit=crop&w=200&q=80",
];

type GuestSeed = {
  id: string;
  firstName: string;
  languages: string[];
  homeCity: string;
  bio: string;
  interests: string[];
  /** Omit for no-photo demo profiles */
  avatarIndex?: number;
  deskNotes?: string;
  tags?: string[];
  blacklisted?: boolean;
  blacklistReason?: string;
};

/**
 * 27 checked-in demo guests.
 * Aya + Leo deliberately have no avatarUrl (empty staff avatar state).
 */
const GUEST_SEEDS: GuestSeed[] = [
  {
    id: "trv_maya",
    firstName: "Maya",
    languages: ["English", "Spanish"],
    homeCity: "Bristol",
    bio: "Slow mornings, loud dinners, and a soft spot for courtyard plants.",
    interests: ["food", "photography", "language exchange"],
    avatarIndex: 0,
    deskNotes: "Returning guest — prefers lower bunk near the courtyard window.",
    tags: ["returning", "friendly"],
  },
  {
    id: "trv_jonas",
    firstName: "Jonas",
    languages: ["German", "English"],
    homeCity: "Berlin",
    bio: "Between jobs and cities — collecting café tips and rooftop sunsets.",
    interests: ["coffee", "nightlife", "running"],
    avatarIndex: 1,
    deskNotes: "Paid deposit online — collect towel fee at desk.",
    tags: ["balance-due"],
  },
  {
    id: "trv_aya",
    firstName: "Aya",
    languages: ["Japanese", "English", "Spanish"],
    homeCity: "Osaka",
    bio: "Sketching plazas and hunting for quiet museums.",
    interests: ["culture", "drawing", "markets"],
    // no photo
  },
  {
    id: "trv_leo",
    firstName: "Leo",
    languages: ["Portuguese", "English"],
    homeCity: "Lisbon",
    bio: "Here for a week of music nights and people who cook too much pasta.",
    interests: ["music", "cooking", "football"],
    // no photo
  },
  {
    id: "trv_nora",
    firstName: "Nora",
    languages: ["English", "Swedish"],
    homeCity: "Stockholm",
    bio: "Early runs and late terrace chats.",
    interests: ["running", "design"],
    avatarIndex: 3,
  },
  {
    id: "trv_kai",
    firstName: "Kai",
    languages: ["English", "Mandarin"],
    homeCity: "Singapore",
    bio: "Mapping street food between coworking sessions.",
    interests: ["food", "tech"],
    avatarIndex: 5,
  },
  {
    id: "trv_priya",
    firstName: "Priya",
    languages: ["English", "Hindi"],
    homeCity: "Mumbai",
    bio: "Looking for gallery days and quiet corners.",
    interests: ["art", "yoga"],
    avatarIndex: 4,
  },
  {
    id: "trv_sam",
    firstName: "Sam",
    languages: ["English"],
    homeCity: "Toronto",
    bio: "Always packing a pack of cards.",
    interests: ["games", "comedy"],
    avatarIndex: 2,
  },
  {
    id: "trv_ines",
    firstName: "Inés",
    languages: ["Spanish", "French"],
    homeCity: "Barcelona",
    bio: "Weekend hop from the coast.",
    interests: ["markets", "wine"],
    avatarIndex: 6,
  },
  {
    id: "trv_marta",
    firstName: "Marta",
    languages: ["Polish", "English"],
    homeCity: "Kraków",
    bio: "Architecture walks before breakfast.",
    interests: ["architecture", "coffee"],
    avatarIndex: 7,
  },
  {
    id: "trv_theo",
    firstName: "Theo",
    languages: ["French", "English"],
    homeCity: "Lyon",
    bio: "Hostel kitchen experiments welcome.",
    interests: ["cooking", "cycling"],
    avatarIndex: 8,
  },
  {
    id: "trv_yuna",
    firstName: "Yuna",
    languages: ["Korean", "English"],
    homeCity: "Seoul",
    bio: "Film nights and plaza people-watching.",
    interests: ["film", "photography"],
    avatarIndex: 10,
  },
  {
    id: "trv_hugo",
    firstName: "Hugo",
    languages: ["Spanish", "English"],
    homeCity: "Valencia",
    bio: "Here for the music week.",
    interests: ["music", "football"],
    avatarIndex: 11,
  },
  {
    id: "trv_claire",
    firstName: "Claire",
    languages: ["English", "French"],
    homeCity: "Edinburgh",
    bio: "Quiet dorm mornings, loud evenings out.",
    interests: ["books", "nightlife"],
    avatarIndex: 9,
  },
  {
    id: "trv_omar",
    firstName: "Omar",
    languages: ["Arabic", "English"],
    homeCity: "Cairo",
    bio: "Sketch journals and long walks.",
    interests: ["drawing", "history"],
    avatarIndex: 5,
  },
  {
    id: "trv_lina",
    firstName: "Lina",
    languages: ["German", "Spanish"],
    homeCity: "Munich",
    bio: "Climbing walls and courtyard plants.",
    interests: ["climbing", "plants"],
    avatarIndex: 3,
  },
  {
    id: "trv_ben",
    firstName: "Ben",
    languages: ["English"],
    homeCity: "Melbourne",
    bio: "Coffee crawls only.",
    interests: ["coffee", "surfing"],
    avatarIndex: 1,
  },
  {
    id: "trv_freya",
    firstName: "Freya",
    languages: ["Norwegian", "English"],
    homeCity: "Bergen",
    bio: "Looking for a museum buddy.",
    interests: ["museums", "hiking"],
    avatarIndex: 4,
  },
  {
    id: "trv_jae",
    firstName: "Jae",
    languages: ["Korean", "English"],
    homeCity: "Busan",
    bio: "Night photography around Malasaña.",
    interests: ["photography", "nightlife"],
    avatarIndex: 8,
  },
  {
    id: "trv_nina",
    firstName: "Nina",
    languages: ["Italian", "English"],
    homeCity: "Bologna",
    bio: "Pasta swaps in the kitchen.",
    interests: ["cooking", "language exchange"],
    avatarIndex: 6,
  },
  {
    id: "trv_ravi",
    firstName: "Ravi",
    languages: ["English", "Tamil"],
    homeCity: "Chennai",
    bio: "Remote work days, plaza evenings.",
    interests: ["tech", "chess"],
    avatarIndex: 2,
  },
  {
    id: "trv_alex",
    firstName: "Alex",
    languages: ["English", "Dutch"],
    homeCity: "Amsterdam",
    bio: "Bike tours if anyone’s keen.",
    interests: ["cycling", "design"],
    avatarIndex: 11,
  },
  {
    id: "trv_sofia",
    firstName: "Sofía",
    languages: ["Spanish", "English"],
    homeCity: "Madrid",
    bio: "Local tips for first-timers.",
    interests: ["food", "markets"],
    avatarIndex: 0,
    deskNotes: "Local — knows the house. Happy to help new arrivals.",
    tags: ["local", "returning"],
  },
  {
    id: "trv_tom_block",
    firstName: "Tom",
    languages: ["English"],
    homeCity: "Manchester",
    bio: "Previous stay ended badly.",
    interests: [],
    deskNotes: "Do not rebook without owner approval.",
    tags: ["watchlist"],
    blacklisted: true,
    blacklistReason: "Damaged lockers + aggressive to night staff (Mar 2026).",
  },
  {
    id: "trv_mark",
    firstName: "Mark",
    languages: ["English"],
    homeCity: "Chicago",
    bio: "Jazz bars and late checkouts.",
    interests: ["music", "comedy"],
    avatarIndex: 9,
  },
  {
    id: "trv_elena",
    firstName: "Elena",
    languages: ["Russian", "English"],
    homeCity: "Tbilisi",
    bio: "Quiet reading nooks preferred.",
    interests: ["books", "tea"],
    avatarIndex: 7,
  },
  {
    id: "trv_diego",
    firstName: "Diego",
    languages: ["Spanish", "English"],
    homeCity: "Buenos Aires",
    bio: "Football watch parties welcome.",
    interests: ["football", "asado"],
    avatarIndex: 5,
  },
  {
    id: "trv_hana",
    firstName: "Hana",
    languages: ["Czech", "English"],
    homeCity: "Prague",
    bio: "Sketching the courtyard daily.",
    interests: ["drawing", "plants"],
    avatarIndex: 10,
  },
  {
    id: "trv_river",
    firstName: "River",
    languages: ["English", "French"],
    homeCity: "Lyon",
    bio: "Arriving this afternoon — first time in Malasaña.",
    interests: ["markets", "walking"],
    avatarIndex: 3,
  },
];

/** In-house roster guests — Tom is history-only (blacklist demo). */
const ACTIVE_GUEST_SEEDS = GUEST_SEEDS.filter((g) => g.id !== "trv_tom_block");

export const gardenTravellers: Traveller[] = GUEST_SEEDS.map((g) => ({
  id: g.id,
  firstName: g.firstName,
  languages: g.languages,
  homeCity: g.homeCity,
  bio: g.bio,
  interests: g.interests,
  deskNotes: g.deskNotes,
  tags: g.tags,
  blacklisted: g.blacklisted,
  blacklistReason: g.blacklistReason,
  ...(g.avatarIndex !== undefined
    ? { avatarUrl: AVATARS[g.avatarIndex % AVATARS.length] }
    : {}),
}));

/** Assign each active guest a unique bed; Maya keeps demo PIN; River is pending. */
const BED_ASSIGNMENTS = gardenBeds.slice(0, ACTIVE_GUEST_SEEDS.length);

export const gardenStays: Stay[] = ACTIVE_GUEST_SEEDS.map((g, i) => {
  const bed = BED_ASSIGNMENTS[i]!;
  const isPending = g.id === "trv_river";
  const checkInOffset = isPending ? 0 : -((i % 5) + 1);
  const nights = isPending ? 3 : 2 + (i % 5);
  const totalCharge = isPending ? 72 : 48 + (i % 4) * 12;
  const paidAmount =
    g.id === "trv_jonas"
      ? 24
      : g.id === "trv_maya"
        ? 24
        : i % 3 === 0
          ? totalCharge
          : 0;
  const paymentStatus =
    paidAmount >= totalCharge ? ("paid" as const) : paidAmount > 0 ? ("partial" as const) : ("unpaid" as const);
  return {
    id: `stay_${g.id.replace("trv_", "")}_garden`,
    hostelId: HOSTEL,
    travellerId: g.id,
    roomId: bed.roomId,
    bedId: bed.id,
    checkIn: isoDaysFromNow(checkInOffset, isPending ? 15 : 14 + (i % 4)),
    checkOut: isoDaysFromNow(checkInOffset + nights, 11),
    status: isPending ? ("upcoming" as const) : ("checked-in" as const),
    demoPin:
      g.id === "trv_maya"
        ? DEMO_STAY_PIN
        : g.id === "trv_river"
          ? DEMO_PENDING_PIN
          : String(100000 + i).slice(0, 6),
    accessExpiresAt: isoDaysFromNow(checkInOffset + nights + 1, 12),
    totalCharge,
    paidAmount,
    paymentStatus,
    folioNote:
      g.id === "trv_jonas"
        ? "Deposit paid · towel fee outstanding"
        : g.id === "trv_maya"
          ? "Deposit paid online · remainder due — pay from House"
          : undefined,
  };
});

/** Past stays — guest history for returning / blocked guests. */
gardenStays.push(
  {
    id: "stay_maya_past",
    hostelId: HOSTEL,
    travellerId: "trv_maya",
    roomId: "rm_garden_d4",
    bedId: "bed_rm_garden_d4_1",
    checkIn: isoDaysFromNow(-40, 14),
    checkOut: isoDaysFromNow(-37, 11),
    status: "checked-out",
    demoPin: "000000",
    accessExpiresAt: isoDaysFromNow(-36, 12),
    totalCharge: 54,
    paidAmount: 54,
    paymentStatus: "paid",
    folioNote: "Previous visit — paid in full",
  },
  {
    id: "stay_sofia_past",
    hostelId: HOSTEL,
    travellerId: "trv_sofia",
    roomId: "rm_garden_d6",
    bedId: "bed_rm_garden_d6_1",
    checkIn: isoDaysFromNow(-90, 15),
    checkOut: isoDaysFromNow(-87, 11),
    status: "checked-out",
    demoPin: "000001",
    accessExpiresAt: isoDaysFromNow(-86, 12),
    totalCharge: 42,
    paidAmount: 42,
    paymentStatus: "paid",
  },
  {
    id: "stay_tom_past",
    hostelId: HOSTEL,
    travellerId: "trv_tom_block",
    roomId: "rm_garden_d4",
    bedId: "bed_rm_garden_d4_3",
    checkIn: isoDaysFromNow(-120, 16),
    checkOut: isoDaysFromNow(-118, 10),
    status: "checked-out",
    demoPin: "000002",
    accessExpiresAt: isoDaysFromNow(-117, 12),
    totalCharge: 36,
    paidAmount: 0,
    paymentStatus: "unpaid",
    folioNote: "Left without settling · lockers damaged",
  },
);

/** A few departures today so desk House turn work has a live roster link. */
for (const stay of gardenStays) {
  if (
    stay.travellerId === "trv_jonas" ||
    stay.travellerId === "trv_sofia" ||
    stay.travellerId === "trv_mark"
  ) {
    stay.checkOut = isoDaysFromNow(0, 11);
    stay.accessExpiresAt = isoDaysFromNow(1, 12);
  }
}

if (ACTIVE_GUEST_SEEDS.length !== 28) {
  throw new Error(
    `Expected 28 in-house demo guests, got ${ACTIVE_GUEST_SEEDS.length}`,
  );
}
if (gardenTravellers.length !== 29) {
  throw new Error(`Expected 29 travellers (incl. Tom), got ${gardenTravellers.length}`);
}
