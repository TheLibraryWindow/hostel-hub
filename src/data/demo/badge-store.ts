/** Stay-scoped explore progress + house wheel (demo, client localStorage). */

import type { WheelSlice } from "@/lib/wheel-config";
import { DEFAULT_WHEEL_SLICES } from "@/lib/wheel-config";

export type GuestChapter =
  | "house"
  | "info"
  | "out"
  | "events"
  | "people"
  | "you";

export const GUEST_CHAPTERS: GuestChapter[] = [
  "house",
  "info",
  "out",
  "events",
  "people",
  "you",
];

export const GUEST_CHAPTER_LABEL: Record<GuestChapter, string> = {
  house: "House",
  info: "Info",
  out: "Out",
  events: "Events",
  people: "People",
  you: "You",
};

/** @deprecated Use WheelSlice from wheel-config */
export type WheelPrize = WheelSlice;
/** @deprecated */
export type WheelPrizeId = string;

/** Default demo prizes — prefer resolveWheelSlices(hostel). */
export const WHEEL_PRIZES: WheelSlice[] = DEFAULT_WHEEL_SLICES;

export type HouseRewardState = {
  stayId: string;
  visitedChapters: GuestChapter[];
  openedInfoCards: string[];
  requiredInfoCardIds: string[];
  infoRequirementsSynced: boolean;
  wheelUnlocked: boolean;
  spun: boolean;
  prizeId: string | null;
};

const STORAGE_KEY = "hh_house_rewards_v4";

function emptyState(stayId: string): HouseRewardState {
  return {
    stayId,
    visitedChapters: [],
    openedInfoCards: [],
    requiredInfoCardIds: [],
    infoRequirementsSynced: false,
    wheelUnlocked: false,
    spun: false,
    prizeId: null,
  };
}

export function computeWheelUnlocked(state: HouseRewardState): boolean {
  const chaptersDone = GUEST_CHAPTERS.every((c) =>
    state.visitedChapters.includes(c),
  );
  if (!chaptersDone || !state.infoRequirementsSynced) return false;
  return state.requiredInfoCardIds.every((id) =>
    state.openedInfoCards.includes(id),
  );
}

function withUnlock(state: HouseRewardState): HouseRewardState {
  return {
    ...state,
    wheelUnlocked: computeWheelUnlocked(state),
  };
}

function isGuestChapter(v: unknown): v is GuestChapter {
  return (
    typeof v === "string" &&
    (GUEST_CHAPTERS as readonly string[]).includes(v)
  );
}

function migrate(raw: Record<string, unknown>, stayId: string): HouseRewardState {
  const visited = Array.isArray(raw.visitedChapters)
    ? raw.visitedChapters.filter(isGuestChapter)
    : [];
  const opened = Array.isArray(raw.openedInfoCards)
    ? raw.openedInfoCards.filter((id): id is string => typeof id === "string")
    : [];
  const required = Array.isArray(raw.requiredInfoCardIds)
    ? raw.requiredInfoCardIds.filter((id): id is string => typeof id === "string")
    : [];
  return withUnlock({
    stayId,
    visitedChapters: visited,
    openedInfoCards: opened,
    requiredInfoCardIds: required,
    infoRequirementsSynced: Boolean(raw.infoRequirementsSynced),
    wheelUnlocked: false,
    spun: Boolean(raw.spun),
    prizeId: (raw.prizeId as WheelPrizeId | null) ?? null,
  });
}

function readRaw(): Record<string, HouseRewardState> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, HouseRewardState>;
    return {};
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
    if (!Array.isArray(existing.visitedChapters)) {
      return migrate(existing as unknown as Record<string, unknown>, stayId);
    }
    return withUnlock(existing);
  }
  return emptyState(stayId);
}

export function saveHouseRewardState(state: HouseRewardState): HouseRewardState {
  const next = withUnlock(state);
  const all = readRaw();
  all[next.stayId] = next;
  writeRaw(all);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("hh-house-rewards", { detail: next }),
    );
  }
  return next;
}

export function recordChapterVisit(
  stayId: string,
  chapter: GuestChapter,
): HouseRewardState {
  const prev = getHouseRewardState(stayId);
  if (prev.visitedChapters.includes(chapter)) return prev;
  return saveHouseRewardState({
    ...prev,
    visitedChapters: [...prev.visitedChapters, chapter],
  });
}

export function syncInfoCardRequirements(
  stayId: string,
  cardIds: string[],
): HouseRewardState {
  const prev = getHouseRewardState(stayId);
  const same =
    prev.infoRequirementsSynced &&
    prev.requiredInfoCardIds.length === cardIds.length &&
    cardIds.every((id) => prev.requiredInfoCardIds.includes(id));
  if (same) return withUnlock(prev);
  return saveHouseRewardState({
    ...prev,
    requiredInfoCardIds: [...cardIds],
    infoRequirementsSynced: true,
  });
}

export function recordInfoCardOpen(
  stayId: string,
  cardId: string,
): HouseRewardState {
  const prev = getHouseRewardState(stayId);
  if (prev.openedInfoCards.includes(cardId)) return prev;
  return saveHouseRewardState({
    ...prev,
    openedInfoCards: [...prev.openedInfoCards, cardId],
  });
}

export function spinHouseWheel(
  stayId: string,
  slices: WheelSlice[] = DEFAULT_WHEEL_SLICES,
): HouseRewardState {
  const prev = getHouseRewardState(stayId);
  if (!prev.wheelUnlocked) return prev;
  if (prev.spun && prev.prizeId) return prev;
  const pool = slices.length > 0 ? slices : DEFAULT_WHEEL_SLICES;

  let hash = 0;
  for (let i = 0; i < stayId.length; i++) {
    hash = (hash * 31 + stayId.charCodeAt(i)) >>> 0;
  }
  const prize = pool[hash % pool.length];
  return saveHouseRewardState({
    ...prev,
    spun: true,
    prizeId: prize.id,
  });
}

/** Demo reset — clears explore progress and wheel spin for this stay. */
export function resetHouseRewards(stayId: string): HouseRewardState {
  return saveHouseRewardState(emptyState(stayId));
}

export function clearHouseRewards(stayId: string) {
  const all = readRaw();
  delete all[stayId];
  writeRaw(all);
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("hh-house-rewards", { detail: emptyState(stayId) }),
    );
  }
}

export function prizeById(
  id: string | null,
  slices: WheelSlice[] = DEFAULT_WHEEL_SLICES,
): WheelSlice | null {
  if (!id) return null;
  return slices.find((p) => p.id === id) ?? null;
}

/* —— Legacy exports kept so older imports don’t hard-crash —— */
/** @deprecated Explore progress replaced stamp badges. */
export type StayBubbleId = string;
/** @deprecated */
export type HouseBadgeId = string;
/** @deprecated */
export const HOUSE_BADGES: { id: string; title: string; tone: string }[] = [];
/** @deprecated */
export function recordBubbleOpen(stayId: string): HouseRewardState {
  return getHouseRewardState(stayId);
}
/** @deprecated */
export function recordStamp(stayId: string): HouseRewardState {
  return getHouseRewardState(stayId);
}
/** @deprecated */
export function recordBubblePop(stayId: string): HouseRewardState {
  return getHouseRewardState(stayId);
}
