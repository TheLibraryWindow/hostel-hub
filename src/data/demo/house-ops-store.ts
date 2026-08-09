import {
  rooms as allRooms,
  beds as allBeds,
} from "@/data/demo/seed";
import { listHandoverNotes } from "@/data/demo/staff-store";
import { getActiveStays, getTraveller } from "@/data/stays";
import { getState, updateState } from "@/data/persist/live-db";
import { isSameLocalDay } from "@/lib/guest";
import type {
  BedTurn,
  BedTurnReason,
  BedTurnStatus,
  DailyCloseHandoverPin,
  DailyCloseSnapshot,
  FaultSeverity,
  FaultStatus,
  FaultTicket,
  GuestRequest,
  GuestRequestKind,
  GuestRequestStatus,
  HouseOpsModules,
  IncidentCategory,
  IncidentReport,
  IncidentSeverity,
  IncidentStatus,
  LostFoundItem,
  LostFoundStatus,
} from "@/lib/types";

function localDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function sortFaults(tickets: FaultTicket[]): FaultTicket[] {
  const severityRank: Record<FaultSeverity, number> = {
    urgent: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  const statusRank: Record<FaultStatus, number> = {
    open: 0,
    "in-progress": 1,
    done: 2,
  };
  return [...tickets].sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    if (severityRank[a.severity] !== severityRank[b.severity]) {
      return severityRank[a.severity] - severityRank[b.severity];
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function sortTurns(turns: BedTurn[]): BedTurn[] {
  const statusRank: Record<BedTurnStatus, number> = {
    dirty: 0,
    cleaning: 1,
    ready: 2,
  };
  return [...turns].sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function sortLostFound(items: LostFoundItem[]): LostFoundItem[] {
  const statusRank: Record<LostFoundStatus, number> = {
    found: 0,
    claimed: 1,
    disposed: 2,
  };
  return [...items].sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function sortRequests(requests: GuestRequest[]): GuestRequest[] {
  const statusRank: Record<GuestRequestStatus, number> = {
    open: 0,
    approved: 1,
    declined: 2,
    done: 3,
  };
  return [...requests].sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

function sortIncidents(incidents: IncidentReport[]): IncidentReport[] {
  const statusRank: Record<IncidentStatus, number> = {
    open: 0,
    reviewed: 1,
    closed: 2,
  };
  const severityRank: Record<IncidentSeverity, number> = {
    critical: 0,
    high: 1,
    medium: 2,
    low: 3,
  };
  return [...incidents].sort((a, b) => {
    if (statusRank[a.status] !== statusRank[b.status]) {
      return statusRank[a.status] - statusRank[b.status];
    }
    if (severityRank[a.severity] !== severityRank[b.severity]) {
      return severityRank[a.severity] - severityRank[b.severity];
    }
    return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
  });
}

/** Open first, then by severity / recency. */
export function listFaultTickets(hostelId: string): FaultTicket[] {
  return sortFaults(getState().faults.filter((t) => t.hostelId === hostelId));
}

export function createFaultTicket(input: {
  hostelId: string;
  title: string;
  detail: string;
  location?: string;
  severity?: FaultSeverity;
  reportedBy?: string;
  stayId?: string;
}): FaultTicket {
  return updateState((state) => {
    const now = new Date().toISOString();
    const ticket: FaultTicket = {
      id: `fault_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      title: input.title.trim(),
      detail: input.detail.trim(),
      location: (input.location ?? "").trim() || "House",
      severity: input.severity ?? "medium",
      status: "open",
      reportedBy: (input.reportedBy ?? "Desk").trim() || "Desk",
      createdAt: now,
      updatedAt: now,
      stayId: input.stayId,
    };
    state.faults = [ticket, ...state.faults];
    return ticket;
  });
}

export function setFaultTicketStatus(
  hostelId: string,
  ticketId: string,
  status: FaultStatus,
): FaultTicket | null {
  return updateState((state) => {
    const idx = state.faults.findIndex(
      (t) => t.id === ticketId && t.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: FaultTicket = {
      ...state.faults[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    state.faults = [
      ...state.faults.slice(0, idx),
      next,
      ...state.faults.slice(idx + 1),
    ];
    return next;
  });
}

export function setFaultTicketSeverity(
  hostelId: string,
  ticketId: string,
  severity: FaultSeverity,
): FaultTicket | null {
  return updateState((state) => {
    const idx = state.faults.findIndex(
      (t) => t.id === ticketId && t.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: FaultTicket = {
      ...state.faults[idx],
      severity,
      updatedAt: new Date().toISOString(),
    };
    state.faults = [
      ...state.faults.slice(0, idx),
      next,
      ...state.faults.slice(idx + 1),
    ];
    return next;
  });
}

/**
 * Ensure beds for guests leaving today appear as dirty turns.
 * Idempotent — won't overwrite an existing turn for the same bed.
 * Skips disk commit when nothing new is created (House page lists often).
 */
export async function syncDepartureTurns(
  hostelId: string,
  now = new Date(),
): Promise<BedTurn[]> {
  const leaving = (await getActiveStays(hostelId)).filter((s) =>
    isSameLocalDay(s.checkOut, now),
  );
  if (leaving.length === 0) return [];

  const state = getState();
  const needsCreate = leaving.some((stay) => {
    const existing = state.bedTurns.find(
      (t) =>
        t.hostelId === hostelId &&
        t.bedId === stay.bedId &&
        t.status !== "ready",
    );
    if (existing) return false;

    const readySameBed = state.bedTurns.find(
      (t) => t.hostelId === hostelId && t.bedId === stay.bedId,
    );
    if (readySameBed?.status === "ready" && readySameBed.stayId === stay.id) {
      return false;
    }
    if (readySameBed && readySameBed.stayId === stay.id) return false;

    return !state.bedTurns.some(
      (t) => t.hostelId === hostelId && t.stayId === stay.id,
    );
  });
  if (!needsCreate) return [];

  const guestNames = new Map<string, string | undefined>();
  for (const stay of leaving) {
    const traveller = await getTraveller(stay.travellerId);
    guestNames.set(stay.id, traveller?.firstName);
  }

  return updateState((draft) => {
    const created: BedTurn[] = [];

    for (const stay of leaving) {
      const existing = draft.bedTurns.find(
        (t) =>
          t.hostelId === hostelId &&
          t.bedId === stay.bedId &&
          t.status !== "ready",
      );
      if (existing) continue;

      const readySameBed = draft.bedTurns.find(
        (t) => t.hostelId === hostelId && t.bedId === stay.bedId,
      );
      if (readySameBed?.status === "ready" && readySameBed.stayId === stay.id) {
        continue;
      }
      if (readySameBed && readySameBed.stayId === stay.id) continue;

      const alreadyForStay = draft.bedTurns.some(
        (t) => t.hostelId === hostelId && t.stayId === stay.id,
      );
      if (alreadyForStay) continue;

      const turn: BedTurn = {
        id: `turn_${Date.now().toString(36)}_${stay.bedId.slice(-4)}`,
        hostelId,
        roomId: stay.roomId,
        bedId: stay.bedId,
        status: "dirty",
        reason: "departure",
        guestName: guestNames.get(stay.id),
        stayId: stay.id,
        note: "Leaving today — spawned from roster",
        updatedAt: new Date().toISOString(),
      };
      draft.bedTurns = [turn, ...draft.bedTurns];
      created.push(turn);
    }

    return created;
  });
}

export async function listBedTurns(hostelId: string): Promise<BedTurn[]> {
  await syncDepartureTurns(hostelId);
  return sortTurns(getState().bedTurns.filter((t) => t.hostelId === hostelId));
}

export function setBedTurnStatus(
  hostelId: string,
  turnId: string,
  status: BedTurnStatus,
): BedTurn | null {
  return updateState((state) => {
    const idx = state.bedTurns.findIndex(
      (t) => t.id === turnId && t.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: BedTurn = {
      ...state.bedTurns[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    state.bedTurns = [
      ...state.bedTurns.slice(0, idx),
      next,
      ...state.bedTurns.slice(idx + 1),
    ];
    return next;
  });
}

export function createBedTurn(input: {
  hostelId: string;
  roomId: string;
  bedId: string;
  status?: BedTurnStatus;
  reason?: BedTurnReason;
  guestName?: string;
  note?: string;
}): BedTurn | null {
  const room = allRooms.find(
    (r) => r.id === input.roomId && r.hostelId === input.hostelId,
  );
  const bed = allBeds.find((b) => b.id === input.bedId && b.roomId === input.roomId);
  if (!room || !bed) return null;

  return updateState((state) => {
    const turn: BedTurn = {
      id: `turn_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      roomId: input.roomId,
      bedId: input.bedId,
      status: input.status ?? "dirty",
      reason: input.reason ?? "manual",
      guestName: input.guestName?.trim() || undefined,
      note: input.note?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    state.bedTurns = [turn, ...state.bedTurns];
    return turn;
  });
}

export function listLostFoundItems(hostelId: string): LostFoundItem[] {
  return sortLostFound(
    getState().lostFound.filter((i) => i.hostelId === hostelId),
  );
}

export function createLostFoundItem(input: {
  hostelId: string;
  description: string;
  locationFound: string;
  loggedBy?: string;
}): LostFoundItem {
  return updateState((state) => {
    const item: LostFoundItem = {
      id: `lf_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      description: input.description.trim(),
      locationFound: input.locationFound.trim(),
      status: "found",
      loggedBy: (input.loggedBy ?? "Desk").trim() || "Desk",
      createdAt: new Date().toISOString(),
    };
    state.lostFound = [item, ...state.lostFound];
    return item;
  });
}

export function setLostFoundStatus(
  hostelId: string,
  itemId: string,
  status: LostFoundStatus,
  claimedBy?: string,
): LostFoundItem | null {
  return updateState((state) => {
    const idx = state.lostFound.findIndex(
      (i) => i.id === itemId && i.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: LostFoundItem = {
      ...state.lostFound[idx],
      status,
      claimedAt: status === "claimed" ? new Date().toISOString() : undefined,
      claimedBy: status === "claimed" ? claimedBy?.trim() || "Guest" : undefined,
    };
    state.lostFound = [
      ...state.lostFound.slice(0, idx),
      next,
      ...state.lostFound.slice(idx + 1),
    ];
    return next;
  });
}

export function listGuestRequests(hostelId: string): GuestRequest[] {
  return sortRequests(
    getState().guestRequests.filter((r) => r.hostelId === hostelId),
  );
}

export function createGuestRequest(input: {
  hostelId: string;
  kind: GuestRequestKind;
  guestName: string;
  detail: string;
  stayId?: string;
  roomLabel?: string;
  source?: "guest" | "staff";
  /** When true (guest approval flow), starts as open/pending. */
  requireApproval?: boolean;
}): GuestRequest {
  return updateState((state) => {
    const now = new Date().toISOString();
    const request: GuestRequest = {
      id: `req_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      kind: input.kind,
      status: "open",
      guestName: input.guestName.trim(),
      detail: input.detail.trim(),
      stayId: input.stayId,
      roomLabel: input.roomLabel?.trim() || undefined,
      source: input.source ?? "staff",
      createdAt: now,
      updatedAt: now,
    };
    state.guestRequests = [request, ...state.guestRequests];
    return request;
  });
}

export function setGuestRequestStatus(
  hostelId: string,
  requestId: string,
  status: GuestRequestStatus,
  decidedBy = "Desk",
): GuestRequest | null {
  return updateState((state) => {
    const idx = state.guestRequests.findIndex(
      (r) => r.id === requestId && r.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const now = new Date().toISOString();
    const prev = state.guestRequests[idx];
    const decision =
      status === "approved" || status === "declined"
        ? { decidedBy, decidedAt: now }
        : {};
    const next: GuestRequest = {
      ...prev,
      status,
      updatedAt: now,
      ...decision,
    };
    state.guestRequests = [
      ...state.guestRequests.slice(0, idx),
      next,
      ...state.guestRequests.slice(idx + 1),
    ];
    return next;
  });
}

export function listIncidentReports(hostelId: string): IncidentReport[] {
  return sortIncidents(
    getState().incidents.filter((i) => i.hostelId === hostelId),
  );
}

export function createIncidentReport(input: {
  hostelId: string;
  category: IncidentCategory;
  summary: string;
  severity?: IncidentSeverity;
  roomNote?: string;
  guestNote?: string;
  reportedBy?: string;
}): IncidentReport {
  return updateState((state) => {
    const now = new Date().toISOString();
    const report: IncidentReport = {
      id: `inc_${Date.now().toString(36)}`,
      hostelId: input.hostelId,
      category: input.category,
      summary: input.summary.trim(),
      roomNote: input.roomNote?.trim() || undefined,
      guestNote: input.guestNote?.trim() || undefined,
      severity: input.severity ?? "medium",
      status: "open",
      reportedBy: (input.reportedBy ?? "Desk").trim() || "Desk",
      createdAt: now,
      updatedAt: now,
    };
    state.incidents = [report, ...state.incidents];
    return report;
  });
}

export function setIncidentReportStatus(
  hostelId: string,
  incidentId: string,
  status: IncidentStatus,
): IncidentReport | null {
  return updateState((state) => {
    const idx = state.incidents.findIndex(
      (i) => i.id === incidentId && i.hostelId === hostelId,
    );
    if (idx < 0) return null;
    const next: IncidentReport = {
      ...state.incidents[idx],
      status,
      updatedAt: new Date().toISOString(),
    };
    state.incidents = [
      ...state.incidents.slice(0, idx),
      next,
      ...state.incidents.slice(idx + 1),
    ];
    return next;
  });
}

/** Live preview of what Close day would capture right now. */
export async function buildDailyCloseDraft(
  hostelId: string,
  now = new Date(),
): Promise<Omit<DailyCloseSnapshot, "id" | "closedAt" | "closedBy" | "note">> {
  const state = getState();
  const hostelRooms = allRooms.filter((r) => r.hostelId === hostelId);
  const roomIds = new Set(hostelRooms.map((r) => r.id));
  const totalBeds = allBeds.filter((b) => roomIds.has(b.roomId)).length;
  const active = await getActiveStays(hostelId, now);
  const leavingToday = active.filter((s) => isSameLocalDay(s.checkOut, now))
    .length;
  const openFaults = state.faults.filter(
    (t) => t.hostelId === hostelId && t.status !== "done",
  ).length;
  const pendingGuestRequests = state.guestRequests.filter(
    (r) =>
      r.hostelId === hostelId &&
      (r.status === "open" || r.status === "approved"),
  ).length;
  const openIncidents = state.incidents.filter(
    (i) => i.hostelId === hostelId && i.status !== "closed",
  ).length;
  const pinnedHandoverNotes: DailyCloseHandoverPin[] = listHandoverNotes(
    hostelId,
  )
    .filter((n) => n.pinned && !n.resolved)
    .map((n) => ({
      id: n.id,
      body: n.body,
      authorLabel: n.authorLabel,
    }));

  return {
    hostelId,
    dateKey: localDateKey(now),
    occupiedBeds: active.length,
    totalBeds,
    roomCount: hostelRooms.length,
    leavingToday,
    openFaults,
    pendingGuestRequests,
    openIncidents,
    pinnedHandoverNotes,
  };
}

export function listDailyCloseSnapshots(
  hostelId: string,
): DailyCloseSnapshot[] {
  return [...getState().dailyCloses]
    .filter((s) => s.hostelId === hostelId)
    .sort(
      (a, b) =>
        new Date(b.closedAt).getTime() - new Date(a.closedAt).getTime(),
    );
}

export function getDailyCloseForDate(
  hostelId: string,
  dateKey: string,
): DailyCloseSnapshot | null {
  return (
    getState().dailyCloses.find(
      (s) => s.hostelId === hostelId && s.dateKey === dateKey,
    ) ?? null
  );
}

/** Save (or replace same-day) dated house snapshot. */
export async function saveDailyCloseSnapshot(input: {
  hostelId: string;
  closedBy?: string;
  note?: string;
  now?: Date;
}): Promise<DailyCloseSnapshot> {
  const now = input.now ?? new Date();
  const draft = await buildDailyCloseDraft(input.hostelId, now);
  return updateState((state) => {
    const snapshot: DailyCloseSnapshot = {
      id: `close_${Date.now().toString(36)}`,
      ...draft,
      closedAt: now.toISOString(),
      closedBy: (input.closedBy ?? "Desk").trim() || "Desk",
      note: input.note?.trim() || undefined,
    };

    const existingIdx = state.dailyCloses.findIndex(
      (s) => s.hostelId === input.hostelId && s.dateKey === snapshot.dateKey,
    );
    if (existingIdx >= 0) {
      state.dailyCloses = [
        ...state.dailyCloses.slice(0, existingIdx),
        snapshot,
        ...state.dailyCloses.slice(existingIdx + 1),
      ];
    } else {
      state.dailyCloses = [snapshot, ...state.dailyCloses];
    }
    return snapshot;
  });
}

export async function countOpenHouseOps(
  hostelId: string,
  modules?: HouseOpsModules,
): Promise<{
  openFaults: number;
  dirtyOrCleaning: number;
  foundItems: number;
  openRequests: number;
  pendingApprovals: number;
  openIncidents: number;
}> {
  await syncDepartureTurns(hostelId);
  const state = getState();
  const openFaults =
    !modules || modules.faultTickets
      ? state.faults.filter((t) => t.hostelId === hostelId && t.status !== "done")
          .length
      : 0;
  const dirtyOrCleaning =
    !modules || modules.bedTurns
      ? state.bedTurns.filter(
          (t) =>
            t.hostelId === hostelId &&
            (t.status === "dirty" || t.status === "cleaning"),
        ).length
      : 0;
  const foundItems =
    !modules || modules.lostFound
      ? state.lostFound.filter(
          (i) => i.hostelId === hostelId && i.status === "found",
        ).length
      : 0;
  const openRequests =
    !modules || modules.guestRequests
      ? state.guestRequests.filter(
          (r) =>
            r.hostelId === hostelId &&
            (r.status === "open" || r.status === "approved"),
        ).length
      : 0;
  const pendingApprovals =
    !modules || (modules.guestRequests && modules.guestRequestApproval)
      ? state.guestRequests.filter(
          (r) => r.hostelId === hostelId && r.status === "open",
        ).length
      : 0;
  const openIncidents =
    !modules || modules.incidentReports
      ? state.incidents.filter(
          (i) => i.hostelId === hostelId && i.status !== "closed",
        ).length
      : 0;
  return {
    openFaults,
    dirtyOrCleaning,
    foundItems,
    openRequests,
    pendingApprovals,
    openIncidents,
  };
}
