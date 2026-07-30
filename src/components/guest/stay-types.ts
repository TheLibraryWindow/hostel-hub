import type { EntryMethod } from "@/lib/types";

/** Stay essentials payload for the House guide. */
export type HouseStayData = {
  hostelName: string;
  city: string;
  neighbourhood: string;
  address: string;
  mapsUrl: string;
  entryMethod: EntryMethod;
  buildingDoorCode: string | null;
  roomDoorCode: string | null;
  keyInstructions: string;
  entryNotes: string;
  wifiNetwork: string;
  wifiPassword: string;
  roomLabel: string | null;
  bedLabel: string | null;
  roomHidden: boolean;
  checkInLabel: string;
  checkOutLabel: string;
  checkoutTime: string;
  nightsRemaining: number;
  receptionHours: string;
  receptionPhone: string;
  breakfastInfo: string;
  kitchenHours: string;
  laundryInfo: string;
  luggageStorage: string;
  quietHours: string;
  houseRules: string[];
  accessibilityInfo: string;
  evacuationGuidance: string;
  emergencyContact: string;
};

/** @deprecated alias — prefer HouseStayData */
export type StayOrbitData = HouseStayData;

export type HouseGuideSectionId =
  | "arrival"
  | "room"
  | "house-life"
  | "safety"
  | "around";

export const HOUSE_GUIDE_SECTIONS: {
  id: HouseGuideSectionId;
  label: string;
  tone: string;
}[] = [
  { id: "arrival", label: "Arrival & access", tone: "signal" },
  { id: "room", label: "Your room", tone: "aqua" },
  { id: "house-life", label: "House life", tone: "jade" },
  { id: "safety", label: "Help & safety", tone: "alert" },
  { id: "around", label: "Getting around", tone: "amber" },
];
