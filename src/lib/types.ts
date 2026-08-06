export type AtmosphereTag =
  | "social"
  | "quiet"
  | "creative"
  | "party"
  | "family"
  | "digital-nomad";

export type EventCategory =
  | "hostel"
  | "nearby"
  | "free"
  | "food"
  | "culture"
  | "nightlife"
  | "tours"
  | "outdoors";

export type AnnouncementPriority = "low" | "normal" | "high" | "emergency";

export type EntryMethod = "door-code" | "swipe-key" | "physical-key" | "reception";

/** Demo billing tier — gates scouted nights / venue deals (Pro). */
export type SubscriptionTier = "starter" | "growth" | "pro";

/**
 * Hostel-level House ops modules — Admin toggles which desk/guest panels are live.
 * Nested options (guest reporting, request approval) only apply when their parent module is on.
 */
export interface HouseOpsModules {
  shiftHandover: boolean;
  faultTickets: boolean;
  bedTurns: boolean;
  lostFound: boolean;
  guestRequests: boolean;
  /** Staff-only incident log — injury, theft, conflict, medical, other. */
  incidentReports: boolean;
  /** End-of-day closing ritual — dated house snapshot in demo memory. */
  dailyClose: boolean;
  /** Guest House “Something broken?” — only when faultTickets is on. */
  guestReportIssues: boolean;
  /**
   * Guest can submit requests from House; desk must Approve / Decline.
   * Only when guestRequests is on.
   */
  guestRequestApproval: boolean;
}

export interface Hostel {
  id: string;
  code: string;
  name: string;
  city: string;
  neighbourhood: string;
  country: string;
  address: string;
  latitude: number;
  longitude: number;
  description: string;
  imageUrl: string;
  wifiNetwork: string;
  wifiPassword: string;
  receptionHours: string;
  checkInTime: string;
  checkoutTime: string;
  breakfastInfo: string;
  kitchenHours: string;
  quietHours: string;
  laundryInfo: string;
  luggageStorage: string;
  houseRules: string[];
  accessibilityInfo: string;
  evacuationGuidance: string;
  emergencyContact: string;
  receptionPhone: string;
  entryMethod: EntryMethod;
  buildingDoorCode: string | null;
  roomDoorCode: string | null;
  keyInstructions: string;
  entryNotes: string;
  atmosphere: AtmosphereTag[];
  /** Demo plan; Pro unlocks scouted nights & negotiated venue deals on Out. */
  subscriptionTier?: SubscriptionTier;
  /** Which House ops panels are enabled for this hostel. */
  houseOpsModules?: HouseOpsModules;
  /** Custom house reward wheel slices (Admin → Appearance). */
  wheelConfig?: {
    slices: {
      id: string;
      label: string;
      detail: string;
      icon: string;
      color: string;
    }[];
  };
}

export interface Room {
  id: string;
  hostelId: string;
  name: string;
  type: "dorm" | "private" | "female-dorm" | "mixed-dorm" | "accessible";
}

export interface Bed {
  id: string;
  roomId: string;
  label: string;
}

export interface Traveller {
  id: string;
  firstName: string;
  languages: string[];
  homeCity?: string;
  avatarUrl?: string;
  bio?: string;
  interests?: string[];
  /** Desk CRM notes — survive across stays. */
  deskNotes?: string;
  /** Free-form tags e.g. "early riser", "group leader". */
  tags?: string[];
  /** Soft block — warn reception on Arrivals when the name matches. */
  blacklisted?: boolean;
  blacklistReason?: string;
}

/** Stay folio — demo money on the bed, not a full PMS billing engine. */
export type StayPaymentStatus = "unpaid" | "partial" | "paid" | "comped";

/** Stay-scoped social post — never includes room or bed identifiers. */
export type MeetPostKind = "looking-for" | "hangout" | "offer" | "tip";

export interface MeetPost {
  id: string;
  hostelId: string;
  stayId: string;
  authorTravellerId: string;
  kind: MeetPostKind;
  body: string;
  createdAt: string;
}

export interface Stay {
  id: string;
  hostelId: string;
  travellerId: string;
  roomId: string;
  bedId: string;
  checkIn: string;
  checkOut: string;
  status: "upcoming" | "checked-in" | "checked-out";
  hideRoomFromGuest?: boolean;
  demoPin: string;
  accessExpiresAt: string;
  /** Total charge for this stay in EUR (demo). */
  totalCharge?: number;
  /** Amount already collected in EUR (demo). */
  paidAmount?: number;
  paymentStatus?: StayPaymentStatus;
  /** Short desk note on the folio (e.g. "towel rental"). */
  folioNote?: string;
}

/** Provider-neutral booking — lands on Arrivals before a bed is assigned. */
export type ReservationSource =
  | "mock_booking"
  | "mock_airbnb"
  | "manual"
  | "walk_in";

export type ReservationStatus =
  | "expected"
  | "assigned"
  | "checked_in"
  | "cancelled";

export interface Reservation {
  id: string;
  hostelId: string;
  /** Guest first name (party lead). */
  guestName: string;
  guestCount: number;
  arrivalAt: string;
  departureAt: string;
  /** Requested room type label from OTA, e.g. "6-bed mixed dorm". */
  roomTypeLabel: string;
  source: ReservationSource;
  /** External booking ref when imported (simulation or future live sync). */
  externalId: string | null;
  status: ReservationStatus;
  roomId?: string;
  bedId?: string;
  stayId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
  /** Honest demo labelling for mock OTA imports. */
  isSimulation?: boolean;
  /**
   * Pre-arrival trip link token — guest can open HostelHub before the desk
   * issues a PIN (sales demo + future email confirmations).
   */
  tripToken?: string;
  /** Confirmation email shown in the sales pitch (not used for auth). */
  guestEmail?: string;
  /** Balance still expected at desk (EUR) — from PMS/CSV import. */
  expectedBalance?: number;
  /** Already collected before arrival (EUR). */
  amountPaid?: number;
}

export interface Announcement {
  id: string;
  hostelId: string;
  title: string;
  message: string;
  priority: AnnouncementPriority;
  startsAt: string;
  endsAt: string;
  actionLabel?: string;
  actionHref?: string;
}

/** Desk shift handover note — night→day continuity for reception. */
export interface HandoverNote {
  id: string;
  hostelId: string;
  body: string;
  /** Short desk label, e.g. "Night desk" or "Maya". */
  authorLabel: string;
  createdAt: string;
  pinned: boolean;
  resolved: boolean;
  resolvedAt?: string;
}

/** Fault / repair ticket — house ops desk queue. */
export type FaultSeverity = "low" | "medium" | "high" | "urgent";
export type FaultStatus = "open" | "in-progress" | "done";

export interface FaultTicket {
  id: string;
  hostelId: string;
  title: string;
  detail: string;
  /** Room / area label, e.g. "Floor 2 bathroom". */
  location: string;
  severity: FaultSeverity;
  status: FaultStatus;
  /** Desk label or "Guest · Maya". */
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
  stayId?: string;
}

/** Bed / room turn for housekeeping — dirty → cleaning → ready. */
export type BedTurnStatus = "dirty" | "cleaning" | "ready";
export type BedTurnReason = "departure" | "manual" | "checkout-prep";

export interface BedTurn {
  id: string;
  hostelId: string;
  roomId: string;
  bedId: string;
  status: BedTurnStatus;
  reason: BedTurnReason;
  guestName?: string;
  stayId?: string;
  note?: string;
  updatedAt: string;
}

/** Lost & found log — sticky-note killer for the desk. */
export type LostFoundStatus = "found" | "claimed" | "disposed";

export interface LostFoundItem {
  id: string;
  hostelId: string;
  description: string;
  locationFound: string;
  status: LostFoundStatus;
  loggedBy: string;
  createdAt: string;
  claimedAt?: string;
  claimedBy?: string;
}

/** Guest request queue — late checkout, room move, towels, etc. */
export type GuestRequestKind =
  | "late-checkout"
  | "room-move"
  | "extra-towels"
  | "other";
/** `open` = pending / informal queue item awaiting desk action. */
export type GuestRequestStatus = "open" | "approved" | "declined" | "done";

export interface GuestRequest {
  id: string;
  hostelId: string;
  kind: GuestRequestKind;
  status: GuestRequestStatus;
  guestName: string;
  stayId?: string;
  roomLabel?: string;
  detail: string;
  /** Who filed it — guest House form vs desk. */
  source?: "guest" | "staff";
  /** Desk actor who approved/declined (demo: “Desk”). */
  decidedBy?: string;
  decidedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/** Staff-only incident log — not shown to guests. */
export type IncidentCategory =
  | "injury"
  | "theft"
  | "conflict"
  | "medical"
  | "other";
export type IncidentSeverity = "low" | "medium" | "high" | "critical";
/** Simple desk flow: open → reviewed → closed. */
export type IncidentStatus = "open" | "reviewed" | "closed";

export interface IncidentReport {
  id: string;
  hostelId: string;
  category: IncidentCategory;
  summary: string;
  /** Optional room / area note. */
  roomNote?: string;
  /** Optional guest context (name or stay hint — staff only). */
  guestNote?: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  reportedBy: string;
  createdAt: string;
  updatedAt: string;
}

/** Pinned handover lines captured inside a daily close snapshot. */
export interface DailyCloseHandoverPin {
  id: string;
  body: string;
  authorLabel: string;
}

/**
 * End-of-day house snapshot — occupancy + open queues frozen at close time.
 * Stored in demo memory only.
 */
export interface DailyCloseSnapshot {
  id: string;
  hostelId: string;
  /** Local calendar date key, YYYY-MM-DD. */
  dateKey: string;
  closedAt: string;
  closedBy: string;
  note?: string;
  occupiedBeds: number;
  totalBeds: number;
  roomCount: number;
  leavingToday: number;
  openFaults: number;
  pendingGuestRequests: number;
  openIncidents: number;
  pinnedHandoverNotes: DailyCloseHandoverPin[];
}

/** Curated icons staff pick for facility / rules cards on guest Info. */
export type HouseInfoIconId =
  | "kitchen"
  | "cinema"
  | "laundry"
  | "courtyard"
  | "wifi"
  | "luggage"
  | "safety"
  | "quiet"
  | "bathroom"
  | "general";

/** Staff-managed facility or rules cards shown on the guest Info tab. */
export interface HouseInfoCard {
  id: string;
  hostelId: string;
  title: string;
  body: string;
  iconId: HouseInfoIconId;
  sortOrder: number;
  updatedAt?: string;
}

/**
 * HostelHub-scouted commercial offers on Out.
 * Honest demo labels — not a generic city listings feed.
 */
export type OutDealKind = "house-deal" | "scouted-night" | "partner-offer";

export interface OutDeal {
  kind: OutDealKind;
  /** Short guest-facing offer, e.g. "€8 entry with Garden wristband". */
  offerLabel: string;
  /** Illustrative commercial terms for the sales demo. */
  isExample?: boolean;
}

export interface HostelEvent {
  id: string;
  hostelId: string;
  title: string;
  description: string;
  coverImageUrl: string;
  category: EventCategory[];
  startsAt: string;
  endsAt: string;
  price: number;
  currency: string;
  location: string;
  meetingPoint?: string;
  capacity: number;
  spacesRemaining: number;
  hostName: string;
  attendeePreview: { firstName: string; avatarUrl?: string }[];
  distanceLabel?: string;
  /** Event meeting / venue coordinates (WGS84). */
  latitude: number;
  longitude: number;
  /** Editorial highlight for “Top events” on the guest Events page. */
  featured?: boolean;
  /** Negotiated / scouted offer arranged for this hostel’s guests. */
  deal?: OutDeal;
}

export type RecommendationCategory =
  | "food"
  | "cafe"
  | "culture"
  | "park"
  | "nightlife"
  | "essential"
  | "hidden";

export interface Recommendation {
  id: string;
  city: string;
  hostelId?: string;
  name: string;
  shortDescription: string;
  imageUrl: string;
  category: RecommendationCategory;
  priceLevel: 1 | 2 | 3 | 4;
  distanceLabel: string;
  hostelNote?: string;
  featured?: boolean;
  isPlaceholder?: boolean;
  /** Place coordinates (WGS84) for the Explore map. */
  latitude: number;
  longitude: number;
  /** Standing venue offer negotiated for hostel guests (optional). */
  deal?: OutDeal;
}

export interface WeatherSnapshot {
  label: string;
  temperatureC: number;
  condition: string;
  isDemo: boolean;
}

export interface GuestHomeModel {
  stay: Stay;
  traveller: Traveller;
  hostel: Hostel;
  room: Room;
  bed: Bed;
  announcement: Announcement | null;
  nextEvent: HostelEvent | null;
  featuredRecommendation: Recommendation | null;
  weather: WeatherSnapshot;
  nightsRemaining: number;
  greeting: string;
}
