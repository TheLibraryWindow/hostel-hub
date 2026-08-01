import {
  DEMO_HOSTEL_CODE,
  DEMO_STAFF_HOUSEKEEPING_PIN,
  DEMO_STAFF_PIN,
  DEMO_STAFF_RECEPTION_PIN,
  DEMO_STAY_PIN,
} from "@/data/demo/credentials";
import type { StaffRole } from "@/lib/staff-roles";
import {
  gardenBeds,
  gardenRooms,
  gardenStays,
  gardenTravellers,
} from "@/data/demo/garden-occupancy";
import {
  findLiveStayByAccess,
  getActiveStaysLive,
  getLiveStay,
} from "@/data/demo/stay-store";
import { getStaffHostel } from "@/data/demo/staff-store";
import { getState } from "@/data/persist/live-db";
import type {
  Announcement,
  Bed,
  BedTurn,
  FaultTicket,
  GuestRequest,
  HandoverNote,
  Hostel,
  HostelEvent,
  HouseInfoCard,
  IncidentReport,
  LostFoundItem,
  MeetPost,
  Recommendation,
  Room,
  Stay,
  Traveller,
} from "@/lib/types";

export {
  DEMO_HOSTEL_CODE,
  DEMO_PENDING_PIN,
  DEMO_STAFF_HOUSEKEEPING_PIN,
  DEMO_STAFF_PIN,
  DEMO_STAFF_RECEPTION_PIN,
  DEMO_STAY_PIN,
} from "@/data/demo/credentials";

export const hostels: Hostel[] = [
  {
    id: "hst_garden_mad",
    code: DEMO_HOSTEL_CODE,
    name: "The Garden Hostel",
    city: "Madrid",
    neighbourhood: "Malasaña",
    country: "Spain",
    address: "Calle del Espíritu Santo 18, 28004 Madrid",
    latitude: 40.4255,
    longitude: -3.7038,
    description:
      "A leafy courtyard hostel in the heart of Malasaña — social without being chaotic, and quietly proud of its local recommendations.",
    imageUrl:
      "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1600&q=80",
    wifiNetwork: "GardenHostel-Guest",
    wifiPassword: "malasana2026",
    receptionHours: "08:00 – 23:00",
    checkInTime: "15:00",
    checkoutTime: "11:00",
    breakfastInfo: "Continental breakfast 08:00 – 10:00 in the courtyard kitchen.",
    kitchenHours: "07:00 – 22:00",
    quietHours: "23:00 – 07:00",
    laundryInfo:
      "Washer and dryer in the basement. Tokens at reception (€4 wash, €3 dry). Last load 21:00.",
    luggageStorage:
      "Free luggage room beside reception before check-in and after check-out until 18:00.",
    houseRules: [
      "Quiet hours 23:00 – 07:00 in dorms and corridors.",
      "No smoking indoors — use the courtyard ashtrays.",
      "Guests only after 22:00; daytime visitors welcome in common areas.",
      "Wash your own dishes and wipe kitchen surfaces after cooking.",
      "Lockers are free; bring your own padlock or rent one at reception.",
    ],
    accessibilityInfo:
      "Step-free entrance via the side gate on Calle del Espíritu Santo. Ground-floor accessible bathroom. Lift to floors 1–3. Tell reception if you need a lower bunk.",
    evacuationGuidance:
      "Alarm is a continuous bell. Leave belongings, use the nearest stairs (never the lift), and meet at Plaza de Dos de Mayo by the fountain. Reception will take a headcount.",
    emergencyContact: "+34 900 000 112",
    receptionPhone: "+34 910 000 482",
    entryMethod: "door-code",
    buildingDoorCode: "482#",
    roomDoorCode: "7193",
    keyInstructions:
      "Building door uses the street keypad. Your dorm lock is the four-digit code — turn clockwise after entering.",
    entryNotes: "After 23:00 the courtyard gate locks; use the side keypad on Espíritu Santo.",
    atmosphere: ["social", "creative", "digital-nomad"],
    /** Sales demo behaves as Pro so scouted deals appear on guest Out. */
    subscriptionTier: "pro",
    /** Full House ops suite on for the Garden sales demo. */
    houseOpsModules: {
      shiftHandover: true,
      faultTickets: true,
      bedTurns: true,
      lostFound: true,
      guestRequests: true,
      incidentReports: true,
      dailyClose: true,
      guestReportIssues: true,
      guestRequestApproval: true,
    },
  },
];

export const rooms: Room[] = gardenRooms;
export const beds: Bed[] = gardenBeds;
export const travellers: Traveller[] = gardenTravellers;

/** Relative demo stay anchored around “today” for a credible home screen. */
function isoDaysFromNow(days: number, hour = 14): string {
  const d = new Date();
  d.setHours(hour, 0, 0, 0);
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

function isoHoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export const stays: Stay[] = gardenStays;

/** Seed Meet posts — scoped to hostel + stay; no room/bed leakage. */
export const meetPostsSeed: MeetPost[] = [
  {
    id: "meet_jonas_sunset",
    hostelId: "hst_garden_mad",
    stayId: "stay_jonas_garden",
    authorTravellerId: "trv_jonas",
    kind: "hangout",
    body: "Anyone free for Temple of Debod sunset tonight? Leaving the hostel around 19:15.",
    createdAt: isoHoursFromNow(-5),
  },
  {
    id: "meet_aya_market",
    hostelId: "hst_garden_mad",
    stayId: "stay_aya_garden",
    authorTravellerId: "trv_aya",
    kind: "looking-for",
    body: "Looking for a language-exchange buddy this evening — Spanish practice for café recommendations.",
    createdAt: isoHoursFromNow(-3),
  },
  {
    id: "meet_leo_dinner",
    hostelId: "hst_garden_mad",
    stayId: "stay_leo_garden",
    authorTravellerId: "trv_leo",
    kind: "offer",
    body: "Cooking a big pasta in the courtyard kitchen at 19:00 — two spare plates if you bring a drink.",
    createdAt: isoHoursFromNow(-1.5),
  },
  {
    id: "meet_maya_tip",
    hostelId: "hst_garden_mad",
    stayId: "stay_maya_garden",
    authorTravellerId: "trv_maya",
    kind: "tip",
    body: "Pepe Botella is quiet mid-morning if you need a laptop hour before the plaza fills up.",
    createdAt: isoHoursFromNow(-0.75),
  },
];

export const announcements: Announcement[] = [
  {
    id: "ann_kitchen_close",
    hostelId: "hst_garden_mad",
    title: "Kitchen closes early tonight",
    message:
      "We’re deep-cleaning the courtyard kitchen. Please finish cooking by 20:30. Hot water and tea remain available in the lounge.",
    priority: "normal",
    startsAt: isoDaysFromNow(0, 8),
    endsAt: isoDaysFromNow(0, 23),
    actionLabel: "Kitchen guide",
    actionHref: "/guest/info?card=info_kitchen",
  },
];

/** Shift handover book — night→day continuity for the staff desk. */
export const handoverNotes: HandoverNote[] = [
  {
    id: "ho_boiler_night",
    hostelId: "hst_garden_mad",
    body: "Hot water was intermittent on floor 2 around 02:00 — reset the basement boiler. Watch it on the morning shift.",
    authorLabel: "Night desk",
    createdAt: isoHoursFromNow(-7),
    pinned: true,
    resolved: false,
  },
  {
    id: "ho_river_late",
    hostelId: "hst_garden_mad",
    body: "River (pending PIN) said they’d arrive after 22:00 — leave the side-gate note on the counter.",
    authorLabel: "Evening desk",
    createdAt: isoHoursFromNow(-3),
    pinned: false,
    resolved: false,
  },
  {
    id: "ho_lost_charger",
    hostelId: "hst_garden_mad",
    body: "Lost & found: black USB-C charger left in the cinema. Tagged under reception drawer.",
    authorLabel: "Day desk",
    createdAt: isoHoursFromNow(-26),
    pinned: false,
    resolved: true,
    resolvedAt: isoHoursFromNow(-20),
  },
];

/** Fault / repair tickets for the House ops desk. */
export const faultTickets: FaultTicket[] = [
  {
    id: "fault_shower_d6",
    hostelId: "hst_garden_mad",
    title: "Shower drain slow",
    detail: "Courtyard Dorm 6 shared bathroom — water pooling after morning rush.",
    location: "Courtyard Dorm 6 · bathroom",
    severity: "medium",
    status: "open",
    reportedBy: "Desk",
    createdAt: isoHoursFromNow(-5),
    updatedAt: isoHoursFromNow(-5),
  },
  {
    id: "fault_lock_f8",
    hostelId: "hst_garden_mad",
    title: "Door code keypad sticky",
    detail: "Quiet Dorm 8 keypad needs two tries on the 9 key. Guests complaining since yesterday.",
    location: "Quiet Dorm 8 · door",
    severity: "high",
    status: "in-progress",
    reportedBy: "Night desk",
    createdAt: isoHoursFromNow(-18),
    updatedAt: isoHoursFromNow(-2),
  },
  {
    id: "fault_light_cinema",
    hostelId: "hst_garden_mad",
    title: "Cinema bulb out",
    detail: "Left wall sconce dark — spare bulbs in basement stores.",
    location: "Cinema",
    severity: "low",
    status: "done",
    reportedBy: "Day desk",
    createdAt: isoHoursFromNow(-40),
    updatedAt: isoHoursFromNow(-28),
  },
];

/** Bed turns — departures and open clean work for housekeeping glance. */
export const bedTurns: BedTurn[] = [
  {
    id: "turn_jonas",
    hostelId: "hst_garden_mad",
    roomId: "rm_garden_d4",
    bedId: "bed_rm_garden_d4_2",
    status: "dirty",
    reason: "departure",
    guestName: "Jonas",
    stayId: "stay_jonas_garden",
    note: "Leaving today · strip and wipe locker",
    updatedAt: isoHoursFromNow(-1),
  },
  {
    id: "turn_sofia",
    hostelId: "hst_garden_mad",
    roomId: "rm_garden_t12",
    bedId: "bed_rm_garden_t12_1",
    status: "cleaning",
    reason: "departure",
    guestName: "Sofía",
    stayId: "stay_sofia_garden",
    note: "Housekeeping started 09:15",
    updatedAt: isoHoursFromNow(-0.5),
  },
  {
    id: "turn_mark",
    hostelId: "hst_garden_mad",
    roomId: "rm_garden_t12",
    bedId: "bed_rm_garden_t12_2",
    status: "dirty",
    reason: "departure",
    guestName: "Mark",
    stayId: "stay_mark_garden",
    note: "Leaving today · late jazz night, check under bed",
    updatedAt: isoHoursFromNow(-0.75),
  },
  {
    id: "turn_vacant_d6",
    hostelId: "hst_garden_mad",
    roomId: "rm_garden_d6",
    bedId: "bed_rm_garden_d6_7",
    status: "ready",
    reason: "manual",
    note: "Vacant inventory — flipped yesterday",
    updatedAt: isoHoursFromNow(-20),
  },
];

/** Lost & found log for the desk. */
export const lostFoundItems: LostFoundItem[] = [
  {
    id: "lf_charger",
    hostelId: "hst_garden_mad",
    description: "Black USB-C charger, Anker brick",
    locationFound: "Cinema sofa",
    status: "found",
    loggedBy: "Day desk",
    createdAt: isoHoursFromNow(-6),
  },
  {
    id: "lf_scarf",
    hostelId: "hst_garden_mad",
    description: "Red patterned scarf",
    locationFound: "Courtyard kitchen",
    status: "claimed",
    loggedBy: "Evening desk",
    createdAt: isoHoursFromNow(-30),
    claimedAt: isoHoursFromNow(-22),
    claimedBy: "Guest · Elena",
  },
];

/** Guest request queue — late checkout, moves, towels. */
export const guestRequests: GuestRequest[] = [
  {
    id: "req_late_maya",
    hostelId: "hst_garden_mad",
    kind: "late-checkout",
    status: "open",
    guestName: "Maya",
    stayId: "stay_maya_garden",
    roomLabel: "Courtyard Dorm 4",
    detail: "Can she leave bags until 14:00? Flight at 17:40.",
    source: "guest",
    createdAt: isoHoursFromNow(-2),
    updatedAt: isoHoursFromNow(-2),
  },
  {
    id: "req_towels_hana",
    hostelId: "hst_garden_mad",
    kind: "extra-towels",
    status: "approved",
    guestName: "Hana",
    stayId: "stay_hana_garden",
    roomLabel: "Quiet Dorm 8",
    detail: "Two extra towels — left at reception for pickup.",
    source: "guest",
    decidedBy: "Desk",
    decidedAt: isoHoursFromNow(-7),
    createdAt: isoHoursFromNow(-8),
    updatedAt: isoHoursFromNow(-7),
  },
  {
    id: "req_move_diego",
    hostelId: "hst_garden_mad",
    kind: "room-move",
    status: "done",
    guestName: "Diego",
    stayId: "stay_diego_garden",
    roomLabel: "Twin 12 → Courtyard Dorm 6",
    detail: "Moved closer to friends after quiet-room request.",
    source: "staff",
    decidedBy: "Desk",
    decidedAt: isoHoursFromNow(-40),
    createdAt: isoHoursFromNow(-48),
    updatedAt: isoHoursFromNow(-36),
  },
];

/** Staff-only incident reports for the House ops desk. */
export const incidentReports: IncidentReport[] = [
  {
    id: "inc_noise_courtyard",
    hostelId: "hst_garden_mad",
    category: "conflict",
    summary:
      "Late-night argument in courtyard — two guests raised voices after quiet hours. Separated; both calmed.",
    roomNote: "Courtyard",
    guestNote: "Twin 12 guests · asked to keep it down",
    severity: "medium",
    status: "open",
    reportedBy: "Night desk",
    createdAt: isoHoursFromNow(-4),
    updatedAt: isoHoursFromNow(-4),
  },
  {
    id: "inc_slip_kitchen",
    hostelId: "hst_garden_mad",
    category: "injury",
    summary:
      "Guest slipped on wet kitchen floor near sink — minor bruise, first aid given, declined clinic.",
    roomNote: "Kitchen",
    guestNote: "Maya · Courtyard Dorm 4",
    severity: "low",
    status: "reviewed",
    reportedBy: "Day desk",
    createdAt: isoHoursFromNow(-28),
    updatedAt: isoHoursFromNow(-20),
  },
];

/** Facility & rules cards for guest Info — staff can edit live in the demo store. */
export const houseInfoCards: HouseInfoCard[] = [
  {
    id: "info_kitchen",
    hostelId: "hst_garden_mad",
    title: "Kitchen",
    body: "Open 07:00 – 22:00. Label food with your name and check-out date. Wash up and wipe surfaces after cooking — the next guest shouldn’t inherit your pans. Gas hobs: light with the wall spark, never leave a flame unattended. Fridge space is shared; we clear unmarked items every Wednesday.",
    iconId: "kitchen",
    sortOrder: 10,
  },
  {
    id: "info_courtyard",
    hostelId: "hst_garden_mad",
    title: "Courtyard",
    body: "Our leafy common yard is for meeting, eating, and soft evenings. Smoking only at the ashtray corner. Keep music conversational after 22:00 — dorms face the courtyard. Daytime visitors are welcome; after 22:00, guests only. Stack chairs if you’ve pulled a long table together.",
    iconId: "courtyard",
    sortOrder: 20,
  },
  {
    id: "info_cinema",
    hostelId: "hst_garden_mad",
    title: "Mini cinema",
    body: "The lounge projector is free for guests — pick a film, dim the lights, share the sofas. Headphones preferred after 23:00; otherwise keep volume neighbour-friendly. Return remotes to the sideboard. If a hostel film night is booked, the calendar on the door wins.",
    iconId: "cinema",
    sortOrder: 30,
  },
  {
    id: "info_laundry",
    hostelId: "hst_garden_mad",
    title: "Laundry",
    body: "Washer and dryer in the basement. Tokens at reception (€4 wash, €3 dry). Last load starts by 21:00 so machines finish before quiet hours. Clear the machines promptly — leave wet kit and someone else’s day is ruined. Detergent sachets are at the shelf by the stairs.",
    iconId: "laundry",
    sortOrder: 40,
  },
  {
    id: "info_quiet",
    hostelId: "hst_garden_mad",
    title: "Quiet hours & communal rules",
    body: "Quiet hours 23:00 – 07:00 in dorms and corridors. No smoking indoors. Guests only after 22:00 in common areas. Lockers are free — bring a padlock or rent one at reception. Treat shared space like a home you share with strangers you’ll like tomorrow.",
    iconId: "quiet",
    sortOrder: 50,
  },
  {
    id: "info_bathroom",
    hostelId: "hst_garden_mad",
    title: "Bathrooms",
    body: "Shared bathrooms on each floor. Leave showers as you’d hope to find them — hang mats, bin waste, wipe the mirror if you’ve steamed it. Ground-floor accessible bathroom by the side gate. Hot water is plentiful; morning rush peaks 08:00 – 09:30.",
    iconId: "bathroom",
    sortOrder: 60,
  },
  {
    id: "info_luggage",
    hostelId: "hst_garden_mad",
    title: "Luggage",
    body: "Free luggage room beside reception before check-in and after check-out until 18:00. Tag bags with your name. Oversized boards and bikes: ask the desk — courtyard storage is limited. Don’t leave valuables in the luggage room; use your locker.",
    iconId: "luggage",
    sortOrder: 70,
  },
  {
    id: "info_safety",
    hostelId: "hst_garden_mad",
    title: "Safety & evacuation",
    body: "Alarm is a continuous bell. Leave belongings, use the nearest stairs (never the lift), and meet at Plaza de Dos de Mayo by the fountain. Reception takes a headcount. Emergency line: +34 900 000 112. Tell the desk if you need a lower bunk or step-free routes.",
    iconId: "safety",
    sortOrder: 80,
  },
];

/** Hostel courtyard / meeting point — matches seed hostel coordinates. */
const HOSTEL_LAT = 40.4255;
const HOSTEL_LNG = -3.7038;

export const events: HostelEvent[] = [
  {
    id: "evt_family_dinner",
    hostelId: "hst_garden_mad",
    title: "Hostel family dinner",
    description:
      "A long table in the courtyard, seasonal Spanish plates, and plenty of time to meet the people staying beside you.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80",
    category: ["hostel", "food"],
    startsAt: isoDaysFromNow(0, 20),
    endsAt: isoDaysFromNow(0, 22),
    price: 12,
    currency: "EUR",
    location: "Courtyard kitchen",
    meetingPoint: "Reception at 19:45",
    capacity: 18,
    spacesRemaining: 5,
    hostName: "Sofía · Activities",
    featured: true,
    deal: {
      kind: "house-deal",
      offerLabel: "Set menu €12 · Garden guests only",
    },
    latitude: HOSTEL_LAT,
    longitude: HOSTEL_LNG,
    attendeePreview: [
      { firstName: "Jonas" },
      { firstName: "Aya" },
      { firstName: "Leo" },
    ],
  },
  {
    id: "evt_walking_tour",
    hostelId: "hst_garden_mad",
    title: "Free Malasaña walking tour",
    description:
      "Street art, markets, and the quieter corners locals actually use. Ends with a café recommendation near Plaza de Dos de Mayo.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "free", "tours", "culture"],
    startsAt: isoDaysFromNow(1, 11),
    endsAt: isoDaysFromNow(1, 13),
    price: 0,
    currency: "EUR",
    location: "Plaza de Dos de Mayo",
    meetingPoint: "Hostel entrance",
    capacity: 20,
    spacesRemaining: 12,
    hostName: "Local Guides Collective",
    distanceLabel: "8 min walk",
    latitude: 40.427,
    longitude: -3.7039,
    attendeePreview: [{ firstName: "Nora" }, { firstName: "Kai" }],
  },
  {
    id: "evt_language_exchange",
    hostelId: "hst_garden_mad",
    title: "Language exchange evening",
    description:
      "Spanish, English, and whatever else is in the room. Soft drinks at the bar — conversation is the main event.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=1200&q=80",
    category: ["hostel", "culture", "free"],
    startsAt: isoDaysFromNow(2, 19),
    endsAt: isoDaysFromNow(2, 21),
    price: 0,
    currency: "EUR",
    location: "Lounge",
    capacity: 24,
    spacesRemaining: 16,
    hostName: "Reception",
    latitude: HOSTEL_LAT + 0.00035,
    longitude: HOSTEL_LNG + 0.00025,
    attendeePreview: [{ firstName: "Priya" }],
  },
  {
    id: "evt_comedy_competition",
    hostelId: "hst_garden_mad",
    title: "Open mic comedy competition",
    description:
      "Travellers and locals take five minutes each. Vote with applause — winner gets a round of vermouth from the house.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1527224857830-43a7acc85260?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "nightlife", "culture"],
    startsAt: isoDaysFromNow(2, 21),
    endsAt: isoDaysFromNow(2, 23),
    price: 8,
    currency: "EUR",
    location: "Café Teatro Lara",
    meetingPoint: "Meet at hostel entrance 20:30",
    capacity: 40,
    spacesRemaining: 14,
    hostName: "Comedy Club Madrid",
    distanceLabel: "12 min walk",
    featured: true,
    deal: {
      kind: "scouted-night",
      offerLabel: "€8 entry · hostel block held until 20:15",
      isExample: true,
    },
    latitude: 40.4212,
    longitude: -3.7068,
    attendeePreview: [{ firstName: "Sam" }, { firstName: "Inés" }],
  },
  {
    id: "evt_music_night",
    hostelId: "hst_garden_mad",
    title: "Courtyard music night",
    description:
      "Acoustic sets under the vines — guitars, a borrowed cajón, and whoever else wants a turn. Soft drinks and cava available.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80",
    category: ["hostel", "nightlife"],
    startsAt: isoDaysFromNow(3, 20),
    endsAt: isoDaysFromNow(3, 23),
    price: 5,
    currency: "EUR",
    location: "Courtyard",
    meetingPoint: "Reception from 19:45",
    capacity: 30,
    spacesRemaining: 9,
    hostName: "Sofía · Activities",
    featured: true,
    latitude: HOSTEL_LAT + 0.0002,
    longitude: HOSTEL_LNG - 0.00035,
    attendeePreview: [{ firstName: "Marta" }, { firstName: "Theo" }, { firstName: "Yuna" }],
  },
  {
    id: "evt_wine_tasting",
    hostelId: "hst_garden_mad",
    title: "Rioja & Ribera wine tasting",
    description:
      "Four pours with a local sommelier, cheese boards, and no pretension. HostelHub negotiated a Garden rate — show your stay PIN at the door.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "food", "culture"],
    startsAt: isoDaysFromNow(1, 19),
    endsAt: isoDaysFromNow(1, 21),
    price: 22,
    currency: "EUR",
    location: "Bodega Malasaña",
    meetingPoint: "Calle del Pez 12",
    capacity: 16,
    spacesRemaining: 4,
    hostName: "Elena · Bodega",
    distanceLabel: "6 min walk",
    featured: true,
    deal: {
      kind: "partner-offer",
      offerLabel: "€22 tasting · €5 off walk-in with Garden PIN",
      isExample: true,
    },
    latitude: 40.4248,
    longitude: -3.7072,
    attendeePreview: [{ firstName: "Hugo" }, { firstName: "Claire" }],
  },
  {
    id: "evt_film_night",
    hostelId: "hst_garden_mad",
    title: "Courtyard film night",
    description:
      "A Spanish classic projected on the white wall — blankets, popcorn, and subtitles. Quiet enough for early checkout tomorrow.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80",
    category: ["hostel", "culture", "free"],
    startsAt: isoDaysFromNow(4, 21),
    endsAt: isoDaysFromNow(4, 23),
    price: 0,
    currency: "EUR",
    location: "Courtyard",
    capacity: 28,
    spacesRemaining: 18,
    hostName: "Reception",
    latitude: HOSTEL_LAT - 0.00025,
    longitude: HOSTEL_LNG + 0.0003,
    attendeePreview: [{ firstName: "Omar" }],
  },
  {
    id: "evt_cooking",
    hostelId: "hst_garden_mad",
    title: "Paella cooking workshop",
    description:
      "Cook a proper Valencian-style paella together in the courtyard kitchen, then eat what you made. Aprons provided; enthusiasm required.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&w=1200&q=80",
    category: ["hostel", "food"],
    startsAt: isoDaysFromNow(3, 17),
    endsAt: isoDaysFromNow(3, 20),
    price: 18,
    currency: "EUR",
    location: "Courtyard kitchen",
    meetingPoint: "Reception at 16:45",
    capacity: 12,
    spacesRemaining: 3,
    hostName: "Chef Dani",
    latitude: HOSTEL_LAT - 0.00035,
    longitude: HOSTEL_LNG - 0.0002,
    attendeePreview: [{ firstName: "Lina" }, { firstName: "Ben" }],
  },
  {
    id: "evt_retiro_picnic",
    hostelId: "hst_garden_mad",
    title: "Retiro park picnic & stroll",
    description:
      "Meet at the lake, share snacks from the market, and wander the quieter paths behind the Crystal Palace. Bring a water bottle.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "outdoors", "free"],
    startsAt: isoDaysFromNow(3, 12),
    endsAt: isoDaysFromNow(3, 15),
    price: 0,
    currency: "EUR",
    location: "Retiro Park lake",
    meetingPoint: "Metro Retiro exit — look for the green Garden flag",
    capacity: 16,
    spacesRemaining: 11,
    hostName: "Local Guides Collective",
    distanceLabel: "25 min metro",
    latitude: 40.4172,
    longitude: -3.6835,
    attendeePreview: [{ firstName: "Freya" }, { firstName: "Jae" }],
  },
  {
    id: "evt_tapas_crawl",
    hostelId: "hst_garden_mad",
    title: "Chueca tapas crawl",
    description:
      "Three stops, small plates, and a local who knows which bars still do free tapa with a drink. Pace yourself — we finish before midnight.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "food", "nightlife", "tours"],
    startsAt: isoDaysFromNow(4, 19),
    endsAt: isoDaysFromNow(4, 22),
    price: 28,
    currency: "EUR",
    location: "Plaza de Chueca",
    meetingPoint: "Hostel entrance 18:45",
    capacity: 14,
    spacesRemaining: 6,
    hostName: "Taste Madrid",
    distanceLabel: "10 min walk",
    latitude: 40.4226,
    longitude: -3.6978,
    attendeePreview: [{ firstName: "Nina" }, { firstName: "Ravi" }],
  },
  {
    id: "evt_debod_sunset",
    hostelId: "hst_garden_mad",
    title: "Temple of Debod sunset",
    description:
      "Walk up together for golden hour at Madrid’s Egyptian temple. Photos, then a cheap cerveza recommendation on the way back.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "outdoors", "free", "culture"],
    startsAt: isoDaysFromNow(1, 20),
    endsAt: isoDaysFromNow(1, 21),
    price: 0,
    currency: "EUR",
    location: "Templo de Debod",
    meetingPoint: "Hostel entrance 19:15",
    capacity: 20,
    spacesRemaining: 15,
    hostName: "Reception",
    distanceLabel: "20 min walk",
    latitude: 40.424,
    longitude: -3.7178,
    attendeePreview: [{ firstName: "Alex" }],
  },
  {
    id: "evt_flamenco",
    hostelId: "hst_garden_mad",
    title: "Intimate flamenco night",
    description:
      "A small tablao in Lavapiés — no tourist-bus seating. HostelHub scouted the night and held a Garden corner with shared sangria included.",
    coverImageUrl:
      "https://images.unsplash.com/photo-1504609813442-a8924e83f76e?auto=format&fit=crop&w=1200&q=80",
    category: ["nearby", "nightlife", "culture"],
    startsAt: isoDaysFromNow(5, 21),
    endsAt: isoDaysFromNow(5, 23),
    price: 25,
    currency: "EUR",
    location: "Tablao Lavapiés",
    meetingPoint: "Metro Lavapiés — host holds a Garden sign",
    capacity: 12,
    spacesRemaining: 2,
    hostName: "Casa Flamenca",
    distanceLabel: "18 min metro",
    deal: {
      kind: "scouted-night",
      offerLabel: "€25 reserved seats · usually €35 walk-in",
      isExample: true,
    },
    latitude: 40.4098,
    longitude: -3.7008,
    attendeePreview: [{ firstName: "Sofía" }, { firstName: "Mark" }],
  },
];

export const recommendations: Recommendation[] = [
  {
    id: "rec_mercado",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Mercado de San Ildefonso",
    shortDescription:
      "A multi-level food market for an easy solo dinner — tapas upstairs, quieter corners below.",
    imageUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=1400&q=80",
    category: "food",
    priceLevel: 2,
    distanceLabel: "12 min walk",
    hostelNote: "Reception favourite for first-night dinners.",
    featured: true,
    isPlaceholder: true,
    deal: {
      kind: "partner-offer",
      offerLabel: "10% off upstairs plates with Garden stay PIN",
      isExample: true,
    },
    latitude: 40.4241,
    longitude: -3.7056,
  },
  {
    id: "rec_retiro",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Retiro Park lake",
    shortDescription:
      "Rent a rowboat or simply sit under the trees when the city gets loud.",
    imageUrl:
      "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1200&q=80",
    category: "park",
    priceLevel: 1,
    distanceLabel: "25 min metro",
    hostelNote: "Take the metro to Retiro — avoid the midday heat.",
    isPlaceholder: true,
    latitude: 40.4172,
    longitude: -3.6835,
  },
  {
    id: "rec_pepe_botella",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Café Pepe Botella",
    shortDescription:
      "A classic Malasaña café for a slow flat white and people-watching on the plaza edge.",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80",
    category: "cafe",
    priceLevel: 2,
    distanceLabel: "4 min walk",
    hostelNote: "Quieter mid-morning than late afternoon.",
    isPlaceholder: true,
    latitude: 40.4264,
    longitude: -3.7032,
  },
  {
    id: "rec_dos_de_mayo",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Plaza de Dos de Mayo",
    shortDescription:
      "The neighbourhood’s living room — benches, street musicians, and an easy meet-up point.",
    imageUrl:
      "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1200&q=80",
    category: "park",
    priceLevel: 1,
    distanceLabel: "3 min walk",
    hostelNote: "Best around golden hour before the plaza fills up.",
    isPlaceholder: true,
    latitude: 40.427,
    longitude: -3.704,
  },
  {
    id: "rec_romanticismo",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Museo del Romanticismo",
    shortDescription:
      "A calm townhouse museum — short visit, soft light, and a courtyard pause afterwards.",
    imageUrl:
      "https://images.unsplash.com/photo-1564399579883-451a5d44ec08?auto=format&fit=crop&w=1200&q=80",
    category: "culture",
    priceLevel: 1,
    distanceLabel: "8 min walk",
    hostelNote: "Free for under-18s; check Monday closures.",
    isPlaceholder: true,
    latitude: 40.4259,
    longitude: -3.6989,
  },
  {
    id: "rec_debod",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Temple of Debod",
    shortDescription:
      "Madrid’s Egyptian temple at sunset — walk up together, then a cheap cerveza on the way back.",
    imageUrl:
      "https://images.unsplash.com/photo-1558642452-9d2a7deb7f62?auto=format&fit=crop&w=1200&q=80",
    category: "culture",
    priceLevel: 1,
    distanceLabel: "20 min walk",
    hostelNote: "Arrive 40 minutes before sunset for a spot on the western edge.",
    isPlaceholder: true,
    latitude: 40.424,
    longitude: -3.7178,
  },
  {
    id: "rec_la_latina",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Cava Baja tapas stroll",
    shortDescription:
      "A short hop to La Latina’s tapas spine — share plates, standing bars, and easy first-night energy.",
    imageUrl:
      "https://images.unsplash.com/photo-1515443961218-a51367888e4b?auto=format&fit=crop&w=1200&q=80",
    category: "food",
    priceLevel: 2,
    distanceLabel: "18 min metro",
    hostelNote: "Start early (20:00) if you want a seat without a queue.",
    isPlaceholder: true,
    latitude: 40.4122,
    longitude: -3.7085,
  },
  {
    id: "rec_teatro_barco",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Teatro Barco",
    shortDescription:
      "A tiny floating theatre on the canal — intimate shows and a quietly special night out.",
    imageUrl:
      "https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=1200&q=80",
    category: "nightlife",
    priceLevel: 2,
    distanceLabel: "22 min metro",
    hostelNote: "Book ahead — the cabin holds very few seats.",
    isPlaceholder: true,
    latitude: 40.3915,
    longitude: -3.6972,
  },
  {
    id: "rec_hidden_courtyard",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "Patio del Conde Duque",
    shortDescription:
      "A shaded cultural courtyard for a book, a pause, and free outdoor programming in summer.",
    imageUrl:
      "https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80",
    category: "hidden",
    priceLevel: 1,
    distanceLabel: "10 min walk",
    hostelNote: "Slip in via the main gate on Calle Conde Duque.",
    isPlaceholder: true,
    latitude: 40.4278,
    longitude: -3.7102,
  },
  {
    id: "rec_hanso",
    city: "Madrid",
    hostelId: "hst_garden_mad",
    name: "HanSo Café",
    shortDescription:
      "Matcha, soft lighting, and a laptop-friendly corner when you need a quieter hour.",
    imageUrl:
      "https://images.unsplash.com/photo-1453614512568-c4024d13c247?auto=format&fit=crop&w=1200&q=80",
    category: "cafe",
    priceLevel: 2,
    distanceLabel: "7 min walk",
    hostelNote: "Sockets fill up mid-afternoon — go early if you need to work.",
    isPlaceholder: true,
    latitude: 40.4235,
    longitude: -3.7018,
  },
];

export function findStayByAccess(hostelCode: string, pin: string): Stay | null {
  const hostel = findHostelByCode(hostelCode);
  if (!hostel) return null;
  return findLiveStayByAccess(hostel.id, pin);
}

export function getStayBundle(stayId: string) {
  const stay = getLiveStay(stayId);
  if (!stay) return null;

  const hostel = getStaffHostel(stay.hostelId) ?? hostels.find((h) => h.id === stay.hostelId);
  const traveller = getTravellerById(stay.travellerId);
  const room = rooms.find((r) => r.id === stay.roomId);
  const bed = beds.find((b) => b.id === stay.bedId);

  if (!hostel || !traveller || !room || !bed) return null;

  return { stay, hostel, traveller, room, bed };
}

export function findHostelByCode(hostelCode: string): Hostel | null {
  const code = hostelCode.trim().toLowerCase();
  const liveMatch = Object.values(getState().hostels).find(
    (h) => h.code.toLowerCase() === code,
  );
  if (liveMatch) return liveMatch;
  return hostels.find((h) => h.code.toLowerCase() === code) ?? null;
}

const DEMO_STAFF_PIN_ROLES: Record<string, StaffRole> = {
  [DEMO_STAFF_PIN]: "owner",
  [DEMO_STAFF_RECEPTION_PIN]: "reception",
  [DEMO_STAFF_HOUSEKEEPING_PIN]: "housekeeping",
};

export function verifyStaffAccess(
  hostelCode: string,
  pin: string,
): { hostel: Hostel; role: StaffRole } | null {
  const hostel = findHostelByCode(hostelCode);
  if (!hostel) return null;
  const role = DEMO_STAFF_PIN_ROLES[pin.trim()];
  if (!role) return null;
  return { hostel, role };
}

export function getActiveStaysForHostel(hostelId: string, now = new Date()) {
  return getActiveStaysLive(hostelId, now);
}

export function getTravellerById(id: string): Traveller | undefined {
  return getState().travellers[id] ?? travellers.find((t) => t.id === id);
}
