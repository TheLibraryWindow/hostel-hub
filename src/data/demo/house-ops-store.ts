import {
  bedTurns as seedBedTurns,
  faultTickets as seedFaultTickets,
  guestRequests as seedGuestRequests,
  getTravellerById,
  lostFoundItems as seedLostFound,
  rooms as allRooms,
  beds as allBeds,
} from "@/data/demo/seed";
import { getActiveStaysLive } from "@/data/demo/stay-store";
import { isSameLocalDay } from "@/lib/guest";
import type {
  BedTurn,
  BedTurnReason,
  BedTurnStatus,
  FaultSeverity,
  FaultStatus,
  FaultTicket,
  GuestRequest,
  GuestRequestKind,
  GuestRequestStatus,
  HouseOpsModules,
  LostFoundItem,
  LostFoundStatus,
} from "@/lib/types";

let faultList: FaultTicket[] = seedFaultTickets.map((t) => structuredClone(t));
let turnList: BedTurn[] = seedBedTurns.map((t) => structuredClone(t));
let lostFoundList: LostFoundItem[] = seedLostFound.map((i) =>
  structuredClone(i),
);
let requestList: GuestRequest[] = seedGuestRequests.map((r) =>
  structuredClone(r),
);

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

/** Open first, then by severity / recency. */
export function listFaultTickets(hostelId: string): FaultTicket[] {
  return sortFaults(faultList.filter((t) => t.hostelId === hostelId));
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
  faultList = [ticket, ...faultList];
  return ticket;
}

export function setFaultTicketStatus(
  hostelId: string,
  ticketId: string,
  status: FaultStatus,
): FaultTicket | null {
  const idx = faultList.findIndex(
    (t) => t.id === ticketId && t.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: FaultTicket = {
    ...faultList[idx],
    status,
    updatedAt: new Date().toISOString(),
  };
  faultList = [
    ...faultList.slice(0, idx),
    next,
    ...faultList.slice(idx + 1),
  ];
  return next;
}

export function setFaultTicketSeverity(
  hostelId: string,
  ticketId: string,
  severity: FaultSeverity,
): FaultTicket | null {
  const idx = faultList.findIndex(
    (t) => t.id === ticketId && t.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: FaultTicket = {
    ...faultList[idx],
    severity,
    updatedAt: new Date().toISOString(),
  };
  faultList = [
    ...faultList.slice(0, idx),
    next,
    ...faultList.slice(idx + 1),
  ];
  return next;
}

/**
 * Ensure beds for guests leaving today appear as dirty turns.
 * Idempotent — won't overwrite an existing turn for the same bed.
 */
export function syncDepartureTurns(hostelId: string, now = new Date()): BedTurn[] {
  const leaving = getActiveStaysLive(hostelId).filter((s) =>
    isSameLocalDay(s.checkOut, now),
  );
  const created: BedTurn[] = [];

  for (const stay of leaving) {
    const existing = turnList.find(
      (t) =>
        t.hostelId === hostelId &&
        t.bedId === stay.bedId &&
        t.status !== "ready",
    );
    if (existing) continue;

    const readySameBed = turnList.find(
      (t) => t.hostelId === hostelId && t.bedId === stay.bedId,
    );
    if (readySameBed?.status === "ready" && readySameBed.stayId === stay.id) {
      continue;
    }
    if (readySameBed && readySameBed.stayId === stay.id) continue;

    const alreadyForStay = turnList.some(
      (t) => t.hostelId === hostelId && t.stayId === stay.id,
    );
    if (alreadyForStay) continue;

    const traveller = getTravellerById(stay.travellerId);
    const turn: BedTurn = {
      id: `turn_${Date.now().toString(36)}_${stay.bedId.slice(-4)}`,
      hostelId,
      roomId: stay.roomId,
      bedId: stay.bedId,
      status: "dirty",
      reason: "departure",
      guestName: traveller?.firstName,
      stayId: stay.id,
      note: "Leaving today — spawned from roster",
      updatedAt: new Date().toISOString(),
    };
    turnList = [turn, ...turnList];
    created.push(turn);
  }

  return created;
}

export function listBedTurns(hostelId: string): BedTurn[] {
  syncDepartureTurns(hostelId);
  return sortTurns(turnList.filter((t) => t.hostelId === hostelId));
}

export function setBedTurnStatus(
  hostelId: string,
  turnId: string,
  status: BedTurnStatus,
): BedTurn | null {
  const idx = turnList.findIndex(
    (t) => t.id === turnId && t.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: BedTurn = {
    ...turnList[idx],
    status,
    updatedAt: new Date().toISOString(),
  };
  turnList = [
    ...turnList.slice(0, idx),
    next,
    ...turnList.slice(idx + 1),
  ];
  return next;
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
  turnList = [turn, ...turnList];
  return turn;
}

export function listLostFoundItems(hostelId: string): LostFoundItem[] {
  return sortLostFound(lostFoundList.filter((i) => i.hostelId === hostelId));
}

export function createLostFoundItem(input: {
  hostelId: string;
  description: string;
  locationFound: string;
  loggedBy?: string;
}): LostFoundItem {
  const item: LostFoundItem = {
    id: `lf_${Date.now().toString(36)}`,
    hostelId: input.hostelId,
    description: input.description.trim(),
    locationFound: input.locationFound.trim(),
    status: "found",
    loggedBy: (input.loggedBy ?? "Desk").trim() || "Desk",
    createdAt: new Date().toISOString(),
  };
  lostFoundList = [item, ...lostFoundList];
  return item;
}

export function setLostFoundStatus(
  hostelId: string,
  itemId: string,
  status: LostFoundStatus,
  claimedBy?: string,
): LostFoundItem | null {
  const idx = lostFoundList.findIndex(
    (i) => i.id === itemId && i.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const next: LostFoundItem = {
    ...lostFoundList[idx],
    status,
    claimedAt:
      status === "claimed" ? new Date().toISOString() : undefined,
    claimedBy:
      status === "claimed"
        ? (claimedBy?.trim() || "Guest")
        : undefined,
  };
  lostFoundList = [
    ...lostFoundList.slice(0, idx),
    next,
    ...lostFoundList.slice(idx + 1),
  ];
  return next;
}

export function listGuestRequests(hostelId: string): GuestRequest[] {
  return sortRequests(requestList.filter((r) => r.hostelId === hostelId));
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
  requestList = [request, ...requestList];
  return request;
}

export function setGuestRequestStatus(
  hostelId: string,
  requestId: string,
  status: GuestRequestStatus,
  decidedBy = "Desk",
): GuestRequest | null {
  const idx = requestList.findIndex(
    (r) => r.id === requestId && r.hostelId === hostelId,
  );
  if (idx < 0) return null;
  const now = new Date().toISOString();
  const prev = requestList[idx];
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
  requestList = [
    ...requestList.slice(0, idx),
    next,
    ...requestList.slice(idx + 1),
  ];
  return next;
}

export function countOpenHouseOps(
  hostelId: string,
  modules?: HouseOpsModules,
): {
  openFaults: number;
  dirtyOrCleaning: number;
  foundItems: number;
  openRequests: number;
  pendingApprovals: number;
} {
  syncDepartureTurns(hostelId);
  const openFaults =
    !modules || modules.faultTickets
      ? faultList.filter((t) => t.hostelId === hostelId && t.status !== "done")
          .length
      : 0;
  const dirtyOrCleaning =
    !modules || modules.bedTurns
      ? turnList.filter(
          (t) =>
            t.hostelId === hostelId &&
            (t.status === "dirty" || t.status === "cleaning"),
        ).length
      : 0;
  const foundItems =
    !modules || modules.lostFound
      ? lostFoundList.filter(
          (i) => i.hostelId === hostelId && i.status === "found",
        ).length
      : 0;
  const openRequests =
    !modules || modules.guestRequests
      ? requestList.filter(
          (r) =>
            r.hostelId === hostelId &&
            (r.status === "open" || r.status === "approved"),
        ).length
      : 0;
  const pendingApprovals =
    !modules || (modules.guestRequests && modules.guestRequestApproval)
      ? requestList.filter(
          (r) => r.hostelId === hostelId && r.status === "open",
        ).length
      : 0;
  return {
    openFaults,
    dirtyOrCleaning,
    foundItems,
    openRequests,
    pendingApprovals,
  };
}
