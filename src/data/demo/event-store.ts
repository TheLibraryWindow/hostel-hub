import { getState, updateState } from "@/data/persist/live-db";
import type { HostelEvent } from "@/lib/types";

export function listEventsForHostel(hostelId: string): HostelEvent[] {
  return getState()
    .events.filter((e) => e.hostelId === hostelId)
    .sort(
      (a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime(),
    );
}

export function getEventById(eventId: string): HostelEvent | null {
  return getState().events.find((e) => e.id === eventId) ?? null;
}

export function createEvent(input: Omit<HostelEvent, "id">): HostelEvent {
  return updateState((state) => {
    const event: HostelEvent = {
      ...input,
      id: `evt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    };
    state.events = [...state.events, event];
    return event;
  });
}

export function updateEvent(
  eventId: string,
  patch: Partial<Omit<HostelEvent, "id" | "hostelId">>,
): HostelEvent | null {
  return updateState((state) => {
    const idx = state.events.findIndex((e) => e.id === eventId);
    if (idx < 0) return null;
    const next: HostelEvent = { ...state.events[idx], ...patch };
    state.events = [
      ...state.events.slice(0, idx),
      next,
      ...state.events.slice(idx + 1),
    ];
    return next;
  });
}

export function deleteEvent(eventId: string): boolean {
  return updateState((state) => {
    const before = state.events.length;
    state.events = state.events.filter((e) => e.id !== eventId);
    return state.events.length < before;
  });
}
