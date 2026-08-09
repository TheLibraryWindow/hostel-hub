/**
 * Durable demo "database" — a single JSON file on disk.
 *
 * Never import this module from a client component: it touches Node's `fs`
 * module directly. All access is intended to go through the `*-store.ts`
 * modules in `src/data/demo/`, which are themselves only used from server
 * components / server actions.
 *
 * IMPORTANT (circular imports): this module imports raw seed arrays from
 * `@/data/demo/seed`, and `seed.ts` / the various stores import back from
 * here. That is safe ONLY because every cross-module value is read inside a
 * function body (lazy), never at module top level — so no module ever
 * observes another module's `const` export before it has been initialised.
 * Keep that invariant if you touch this file.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { gardenStays, gardenTravellers } from "@/data/demo/garden-occupancy";
import { seedGardenReservationFixtures } from "@/data/demo/reservation-fixtures";
import {
  announcements as seedAnnouncements,
  bedTurns as seedBedTurns,
  events as seedEvents,
  faultTickets as seedFaultTickets,
  guestRequests as seedGuestRequests,
  handoverNotes as seedHandoverNotes,
  hostels as seedHostels,
  houseInfoCards as seedHouseInfoCards,
  incidentReports as seedIncidentReports,
  lostFoundItems as seedLostFoundItems,
  meetPostsSeed as seedMeetPosts,
} from "@/data/demo/seed";
import type {
  Announcement,
  BedTurn,
  DailyCloseSnapshot,
  FaultTicket,
  GuestRequest,
  HandoverNote,
  Hostel,
  HostelEvent,
  HouseInfoCard,
  IncidentReport,
  LostFoundItem,
  MeetPost,
  Reservation,
  Stay,
  Traveller,
} from "@/lib/types";

export const LIVE_DB_VERSION = 2 as const;

export interface LiveDbState {
  version: typeof LIVE_DB_VERSION;
  hostels: Record<string, Hostel>;
  stays: Record<string, Stay>;
  travellers: Record<string, Traveller>;
  announcements: Announcement[];
  houseInfoCards: HouseInfoCard[];
  handoverNotes: HandoverNote[];
  faults: FaultTicket[];
  bedTurns: BedTurn[];
  lostFound: LostFoundItem[];
  guestRequests: GuestRequest[];
  incidents: IncidentReport[];
  dailyCloses: DailyCloseSnapshot[];
  meetPosts: MeetPost[];
  events: HostelEvent[];
  reservations: Reservation[];
}

const COMMIT_DEBOUNCE_MS = 120;

/** On Vercel the deploy FS is read-only — persist under os.tmpdir(). */
function resolveDbPath(): string {
  if (process.env.VERCEL) {
    return path.join(os.tmpdir(), "hostel-hub.json");
  }
  return path.join(process.cwd(), ".data", "hostel-hub.json");
}

const DB_PATH = resolveDbPath();
const DB_DIR = path.dirname(DB_PATH);

/** Fresh state built from the demo seed data — used on first run only. */
export function buildSeedState(): LiveDbState {
  return {
    version: LIVE_DB_VERSION,
    hostels: Object.fromEntries(
      seedHostels.map((h) => [h.id, structuredClone(h)]),
    ),
    stays: Object.fromEntries(
      gardenStays.map((s) => [s.id, structuredClone(s)]),
    ),
    travellers: Object.fromEntries(
      gardenTravellers.map((t) => [t.id, structuredClone(t)]),
    ),
    announcements: seedAnnouncements.map((a) => structuredClone(a)),
    houseInfoCards: seedHouseInfoCards.map((c) => structuredClone(c)),
    handoverNotes: seedHandoverNotes.map((n) => structuredClone(n)),
    faults: seedFaultTickets.map((t) => structuredClone(t)),
    bedTurns: seedBedTurns.map((t) => structuredClone(t)),
    lostFound: seedLostFoundItems.map((i) => structuredClone(i)),
    guestRequests: seedGuestRequests.map((r) => structuredClone(r)),
    incidents: seedIncidentReports.map((i) => structuredClone(i)),
    dailyCloses: [],
    meetPosts: seedMeetPosts.map((p) => structuredClone(p)),
    events: seedEvents.map((e) => structuredClone(e)),
    reservations: seedGardenReservationFixtures([]),
  };
}

function isLiveDbState(value: unknown): value is LiveDbState {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<LiveDbState>;
  return (
    v.version === LIVE_DB_VERSION &&
    typeof v.hostels === "object" &&
    typeof v.stays === "object" &&
    typeof v.travellers === "object" &&
    Array.isArray(v.announcements) &&
    Array.isArray(v.houseInfoCards) &&
    Array.isArray(v.handoverNotes) &&
    Array.isArray(v.faults) &&
    Array.isArray(v.bedTurns) &&
    Array.isArray(v.lostFound) &&
    Array.isArray(v.guestRequests) &&
    Array.isArray(v.incidents) &&
    Array.isArray(v.dailyCloses) &&
    Array.isArray(v.meetPosts) &&
    Array.isArray(v.events)
  );
}

/** Older on-disk / HMR-cached DBs omit reservations — pad before use. */
function normalizeLiveDbState(state: LiveDbState): boolean {
  let changed = false;
  if (!Array.isArray(state.reservations)) {
    state.reservations = [];
    changed = true;
  }
  const before = state.reservations.length;
  state.reservations = seedGardenReservationFixtures(state.reservations);
  if (state.reservations.length !== before) changed = true;
  return changed;
}

function readStateFromDisk(): LiveDbState | null {
  try {
    const raw = fs.readFileSync(DB_PATH, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return isLiveDbState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeStateToDisk(state: LiveDbState) {
  try {
    fs.mkdirSync(DB_DIR, { recursive: true });
    // Compact JSON — pretty-print was rewriting a large file on every commit.
    fs.writeFileSync(DB_PATH, JSON.stringify(state), "utf8");
  } catch (err) {
    console.error("[live-db] Failed to persist hostel-hub.json:", err);
  }
}

/**
 * Demo stays bake absolute ISO dates at seed time. After a few days on disk
 * every checkout is in the past and the desk shows "0 in house". Re-anchor
 * active demo stays around today while preserving stay length.
 */
function reanchorStaysIfStale(state: LiveDbState, now = new Date()): boolean {
  const live = Object.values(state.stays).filter(
    (s) =>
      s.status !== "checked-out" &&
      new Date(s.checkIn) <= now &&
      new Date(s.checkOut) >= now,
  );
  if (live.length > 0) return false;

  let shifted = 0;
  for (const stay of Object.values(state.stays)) {
    if (stay.status === "checked-out") continue;
    const oldIn = new Date(stay.checkIn);
    const oldOut = new Date(stay.checkOut);
    if (Number.isNaN(oldIn.getTime()) || Number.isNaN(oldOut.getTime())) {
      continue;
    }
    const durationMs = Math.max(
      oldOut.getTime() - oldIn.getTime(),
      24 * 60 * 60 * 1000,
    );
    const checkIn = new Date(now);
    if (stay.status === "checked-in") {
      checkIn.setDate(checkIn.getDate() - 1);
    }
    checkIn.setHours(oldIn.getHours(), oldIn.getMinutes(), 0, 0);
    const checkOut = new Date(checkIn.getTime() + durationMs);
    const accessExpiresAt = new Date(
      checkOut.getTime() + 24 * 60 * 60 * 1000,
    );
    stay.checkIn = checkIn.toISOString();
    stay.checkOut = checkOut.toISOString();
    stay.accessExpiresAt = accessExpiresAt.toISOString();
    shifted += 1;
  }
  return shifted > 0;
}

/**
 * Re-anchor open reservations around today when every arrival date is stale,
 * matching stay re-anchor so Arrivals stays demoable.
 */
function reanchorReservationsIfStale(
  state: LiveDbState,
  now = new Date(),
): boolean {
  if (!Array.isArray(state.reservations)) return false;
  const open = state.reservations.filter(
    (r) => r.status === "expected" || r.status === "assigned",
  );
  if (open.length === 0) return false;
  const anyFresh = open.some((r) => new Date(r.departureAt) >= now);
  if (anyFresh) return false;

  let shifted = 0;
  for (const reservation of open) {
    const oldIn = new Date(reservation.arrivalAt);
    const oldOut = new Date(reservation.departureAt);
    if (Number.isNaN(oldIn.getTime()) || Number.isNaN(oldOut.getTime())) {
      continue;
    }
    const durationMs = Math.max(
      oldOut.getTime() - oldIn.getTime(),
      24 * 60 * 60 * 1000,
    );
    const arrivalAt = new Date(now);
    arrivalAt.setHours(oldIn.getHours(), oldIn.getMinutes(), 0, 0);
    const departureAt = new Date(arrivalAt.getTime() + durationMs);
    reservation.arrivalAt = arrivalAt.toISOString();
    reservation.departureAt = departureAt.toISOString();
    reservation.updatedAt = now.toISOString();
    shifted += 1;
  }
  return shifted > 0;
}

/** Next.js dev HMR re-evaluates this module often — pin state on globalThis. */
type LiveDbGlobal = typeof globalThis & {
  __hostelHubLiveDb?: LiveDbState;
  __hostelHubLiveDbCommitTimer?: ReturnType<typeof setTimeout>;
};

const globalRef = globalThis as LiveDbGlobal;

/** Loads from disk on first access, else seeds fresh state and persists it. */
export function getLiveDb(): LiveDbState {
  if (!globalRef.__hostelHubLiveDb) {
    const fromDisk = readStateFromDisk();
    if (fromDisk) {
      const migrated = normalizeLiveDbState(fromDisk);
      const dirty =
        migrated ||
        reanchorStaysIfStale(fromDisk) ||
        reanchorReservationsIfStale(fromDisk);
      if (dirty) {
        writeStateToDisk(fromDisk);
      }
      globalRef.__hostelHubLiveDb = fromDisk;
    } else {
      const seeded = buildSeedState();
      globalRef.__hostelHubLiveDb = seeded;
      writeStateToDisk(seeded);
    }
  } else if (normalizeLiveDbState(globalRef.__hostelHubLiveDb)) {
    // HMR can keep a pre-migration singleton — pad + seed, then persist.
    writeStateToDisk(globalRef.__hostelHubLiveDb);
  }
  return globalRef.__hostelHubLiveDb;
}

/** Debounced sync write of the current in-memory state to disk. */
export function commitLiveDb(): void {
  const state = getLiveDb();
  if (globalRef.__hostelHubLiveDbCommitTimer) {
    clearTimeout(globalRef.__hostelHubLiveDbCommitTimer);
  }
  globalRef.__hostelHubLiveDbCommitTimer = setTimeout(() => {
    writeStateToDisk(state);
    globalRef.__hostelHubLiveDbCommitTimer = undefined;
  }, COMMIT_DEBOUNCE_MS);
}

/** Flush any pending debounced write immediately (batch mutations). */
export function flushLiveDb(): void {
  if (globalRef.__hostelHubLiveDbCommitTimer) {
    clearTimeout(globalRef.__hostelHubLiveDbCommitTimer);
    globalRef.__hostelHubLiveDbCommitTimer = undefined;
  }
  writeStateToDisk(getLiveDb());
}

/** Read-only-by-convention access to the live singleton. */
export function getState(): LiveDbState {
  return getLiveDb();
}

/** Mutate the live singleton in `fn`, then schedule a debounced commit. */
export function updateState<T>(fn: (state: LiveDbState) => T): T {
  const state = getLiveDb();
  const result = fn(state);
  commitLiveDb();
  return result;
}

/**
 * Replace in-memory + disk state with a fresh Garden seed snapshot.
 * Used by one-click demo reset (live-db path).
 */
export function resetLiveDbToSeed(): LiveDbState {
  if (globalRef.__hostelHubLiveDbCommitTimer) {
    clearTimeout(globalRef.__hostelHubLiveDbCommitTimer);
    globalRef.__hostelHubLiveDbCommitTimer = undefined;
  }
  const seeded = buildSeedState();
  globalRef.__hostelHubLiveDb = seeded;
  writeStateToDisk(seeded);
  return seeded;
}
