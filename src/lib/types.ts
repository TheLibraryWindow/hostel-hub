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
}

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
