/** Stay-scoped house badges + wheel reward (demo, client localStorage). */

export type StayBubbleId =
  | "doors"
  | "bed"
  | "checkout"
  | "reception"
  | "house"
  | "wifi"
  | "daily"
  | "map"
  | "emergency";

export type HouseBadgeId = StayBubbleId;

export type WheelPrizeId =
  | "coffee"
  | "late-checkout"
  | "sticker"
  | "kitchen-slot"
  | "welcome-drink"
  | "laundry-token";

export type WheelPrize = {
  id: WheelPrizeId;
  label: string;
  detail: string;
  /** Simple glyph key for the wheel icon ring */
  icon: "cup" | "clock" | "sticker" | "pot" | "glass" | "shirt";
};

/** Badge titles match House guide topics (glance + sections). */
export const HOUSE_BADGES: {
  id: HouseBadgeId;
  title: string;
  tone: string;
}[] = [
  { id: "doors", title: "Doors", tone: "signal" },
  { id: "bed", title: "Bed", tone: "aqua" },
  { id: "checkout", title: "Exit", tone: "jade" },
  { id: "wifi", title: "Wi-Fi", tone: "lime" },
  { id: "reception", title: "Reception", tone: "sky" },
  { id: "house", title: "House rules", tone: "coral" },
  { id: "daily", title: "Daily", tone: "ink" },
  { id: "map", title: "Map", tone: "amber" },
  { id: "emergency", title: "Emergency", tone: "alert" },
];

export const WHEEL_PRIZES: WheelPrize[] = [
  {
    id: "coffee",
    label: "Free coffee",
    detail: "One complimentary coffee at the hostel bar — show reception.",
    icon: "cup",
  },
  {
    id: "late-checkout",
    label: "+30 min exit",
    detail: "Thirty extra minutes before check-out — ask the desk.",
    icon: "clock",
  },
  {
    id: "sticker",
    label: "House sticker",
    detail: "A Garden Hostel sticker from reception.",
    icon: "sticker",
  },
  {
    id: "kitchen-slot",
    label: "Kitchen priority",
    detail: "First pick of a busy kitchen slot tonight — tell the desk.",
    icon: "pot",
  },
  {
    id: "welcome-drink",
    label: "Welcome drink",
    detail: "One soft drink or beer on the house at happy hour.",
    icon: "glass",
  },
  {
    id: "laundry-token",
    label: "Laundry token",
    detail: "One demo laundry token — claim at reception.",
    icon: "shirt",
  },
];

export type HouseRewardState = {
  stayId: string;
  earned: HouseBadgeId[];
  /** Sections / glance items the guest has viewed (stamp task). */
  opened: StayBubbleId[];
  wheelUnlocked: boolean;
  spun: boolean;
  prizeId: WheelPrizeId | null;
};

const STORAGE_KEY = "hh_house_rewards_v2";

function emptyState(stayId: string): HouseRewardState {
  return {
    stayId,
    earned: [],
    opened: [],
    wheelUnlocked: false,
    spun: false,
    prizeId: null,
  };
}

function migrate(raw: Record<string, unknown>, stayId: string): HouseRewardState {
  const prev = raw as Partial<HouseRewardState> & { popped?: StayBubbleId[] };
  const opened = prev.opened ?? prev.popped ?? [];
  const earned = prev.earned ?? opened;
  return {
    stayId,
    earned,
    opened,
    wheelUnlocked: earned.length >= HOUSE_BADGES.length || Boolean(prev.wheelUnlocked),
    spun: Boolean(prev.spun),
    prizeId: (prev.prizeId as WheelPrizeId | null) ?? null,
  };
}

function readRaw(): Record<string, HouseRewardState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, HouseRewardState>;
    // One-time migrate from v1 if present
    const v1 = window.localStorage.getItem("hh_house_rewards_v1");
    if (!v1) return {};
    const parsed = JSON.parse(v1) as Record<string, Record<string, unknown>>;
    const next: Record<string, HouseRewardState> = {};
    for (const [id, state] of Object.entries(parsed)) {
      next[id] = migrate(state, id);
    }
    writeRaw(next);
    return next;
  } catch {
    return {};
  }
}

function writeRaw(all: Record<string, HouseRewardState>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
  } catch {
    /* quota / private mode */
  }
}

export function getHouseRewardState(stayId: string): HouseRewardState {
  const all = readRaw();
  const existing = all[stayId];
  if (existing && existing.stayId === stayId) {
    if (!existing.opened && (existing as { popped?: StayBubbleId[] }).popped) {
      return migrate(existing as unknown as Record<string, unknown>, stayId);
    }
    return existing;
  }
  return emptyState(stayId);
}

export function saveHouseRewardState(state: HouseRewardState): HouseRewardState {
  const all = readRaw();
  all[state.stayId] = state;
  writeRaw(all);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("hh-house-rewards", { detail: state }),
    );
  }
  return state;
}

/** Earn stamp/badge on first open of a House fundamental. */
export function recordBubbleOpen(
  stayId: string,
  bubbleId: StayBubbleId,
): HouseRewardState {
  const prev = getHouseRewardState(stayId);
  const opened = prev.opened.includes(bubbleId)
    ? prev.opened
    : [...prev.opened, bubbleId];
  const earned = prev.earned.includes(bubbleId)
    ? prev.earned
    : [...prev.earned, bubbleId];
  const wheelUnlocked = earned.length >= HOUSE_BADGES.length;
  return saveHouseRewardState({
    ...prev,
    stayId,
    opened,
    earned,
    wheelUnlocked,
  });
}

/** Alias — stamps are the badges. */
export function recordStamp(
  stayId: string,
  id: StayBubbleId,
): HouseRewardState {
  return recordBubbleOpen(stayId, id);
}

/** @deprecated use recordBubbleOpen / recordStamp */
export function recordBubblePop(
  stayId: string,
  bubbleId: StayBubbleId,
): HouseRewardState {
  return recordBubbleOpen(stayId, bubbleId);
}

export function spinHouseWheel(stayId: string): HouseRewardState {
  const prev = getHouseRewardState(stayId);
  if (!prev.wheelUnlocked) return prev;
  if (prev.spun && prev.prizeId) return prev;

  let hash = 0;
  for (let i = 0; i < stayId.length; i++) {
    hash = (hash * 31 + stayId.charCodeAt(i)) >>> 0;
  }
  const prize = WHEEL_PRIZES[hash % WHEEL_PRIZES.length];
  return saveHouseRewardState({
    ...prev,
    spun: true,
    prizeId: prize.id,
  });
}

export function clearHouseRewards(stayId: string) {
  const all = readRaw();
  delete all[stayId];
  writeRaw(all);
}

export function prizeById(id: WheelPrizeId | null): WheelPrize | null {
  if (!id) return null;
  return WHEEL_PRIZES.find((p) => p.id === id) ?? null;
}
