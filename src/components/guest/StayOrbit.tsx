"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { EntryMethod } from "@/lib/types";
import {
  getHouseRewardState,
  type StayBubbleId as BadgeBubbleId,
} from "@/data/demo/badge-store";

export type StayBubbleId = BadgeBubbleId;

export type StayOrbitData = {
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

export const STAY_SECTION_IDS: Record<StayBubbleId, string> = {
  doors: "stay-doors",
  bed: "stay-bed",
  checkout: "stay-checkout",
  reception: "stay-reception",
  house: "stay-house",
  wifi: "stay-wifi",
  daily: "stay-daily",
  map: "stay-map",
  emergency: "stay-emergency",
};

type BubbleTone =
  | "signal"
  | "aqua"
  | "jade"
  | "sky"
  | "lime"
  | "ink"
  | "amber"
  | "coral"
  | "alert";

type BubbleDef = {
  id: StayBubbleId;
  label: string;
  peek: string;
  tone: BubbleTone;
  wave: number;
  waveIndex: number;
};

type BubbleState = BubbleDef & {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  visible: boolean;
  /** Still sitting in the title expand slot */
  docked: boolean;
};

/** ~2× expand chevron (2.75rem ≈ 44px) */
export const BUBBLE_DIAMETER = 88;
const BUBBLE_R = BUBBLE_DIAMETER / 2;
/** Snap distance to dock back into title slot */
const DOCK_SNAP_PX = 56;

const BUBBLE_DEFS: BubbleDef[] = [
  { id: "doors", label: "Doors & keys", peek: "Doors", tone: "signal", wave: 0, waveIndex: 0 },
  { id: "bed", label: "Your bed", peek: "Bed", tone: "aqua", wave: 0, waveIndex: 1 },
  { id: "checkout", label: "Exit", peek: "Exit", tone: "jade", wave: 0, waveIndex: 2 },
  { id: "reception", label: "Reception", peek: "Desk", tone: "sky", wave: 1, waveIndex: 0 },
  { id: "house", label: "House rules", peek: "Rules", tone: "coral", wave: 2, waveIndex: 0 },
  { id: "wifi", label: "Wi-Fi", peek: "Wi-Fi", tone: "lime", wave: 3, waveIndex: 0 },
  { id: "daily", label: "Daily", peek: "Daily", tone: "ink", wave: 3, waveIndex: 1 },
  { id: "map", label: "Map", peek: "Map", tone: "amber", wave: 3, waveIndex: 2 },
  { id: "emergency", label: "Emergency", peek: "SOS", tone: "alert", wave: 3, waveIndex: 3 },
];

const WAVE_DELAY_MS = [0, 350, 650, 950];
const WITHIN_WAVE_MS = 100;
const INTRO_FAILSAFE_MS = 2400;

const toneClass: Record<BubbleTone, string> = {
  signal: "stay-bubble--signal",
  aqua: "stay-bubble--aqua",
  jade: "stay-bubble--jade",
  sky: "stay-bubble--sky",
  lime: "stay-bubble--lime",
  ink: "stay-bubble--ink",
  amber: "stay-bubble--amber",
  coral: "stay-bubble--coral",
  alert: "stay-bubble--alert",
};

function fieldExtraHeight(undockedCount: number, fieldWidth = 390): number {
  const ratio = Math.min(1, undockedCount / BUBBLE_DEFS.length);
  const base = Math.round(ratio * 200);
  // Wider desktop stage gets more float room as bubbles release
  const wideBonus =
    fieldWidth >= 640 ? Math.round(ratio * 140) : fieldWidth >= 480 ? Math.round(ratio * 60) : 0;
  return base + wideBonus;
}

function slotPosition(
  field: HTMLElement,
  id: StayBubbleId,
  width: number,
  height: number,
  index: number,
): { x: number; y: number } {
  const fieldRect = field.getBoundingClientRect();
  const stage = field.closest(".stay-stage");
  const sectionId = STAY_SECTION_IDS[id];
  const section =
    (stage?.querySelector(`#${sectionId}`) as HTMLElement | null) ??
    document.getElementById(sectionId);
  const chevron = section?.querySelector(
    "[data-stay-chevron]",
  ) as HTMLElement | null;

  let x: number;
  let y: number;
  if (chevron) {
    const cr = chevron.getBoundingClientRect();
    x = cr.left - fieldRect.left + cr.width / 2 - BUBBLE_R;
    y = cr.top - fieldRect.top + cr.height / 2 - BUBBLE_R;
  } else {
    x = Math.max(8, width - BUBBLE_DIAMETER - 10);
    y = Math.min(height - BUBBLE_DIAMETER - 8, Math.max(56, 70 + index * 52));
  }
  const maxX = Math.max(4, width - BUBBLE_DIAMETER - 4);
  const maxY = Math.max(4, height - BUBBLE_DIAMETER - 4);
  return {
    x: Math.min(maxX, Math.max(4, x)),
    y: Math.min(maxY, Math.max(4, y)),
  };
}

function seedBubbles(field: HTMLElement, width: number, height: number): BubbleState[] {
  return BUBBLE_DEFS.map((def, i) => {
    const { x, y } = slotPosition(field, def.id, width, height, i);
    return {
      ...def,
      r: BUBBLE_R,
      x,
      y,
      vx: 0,
      vy: 0,
      visible: false,
      docked: true,
    };
  });
}

function bounceInside(
  pos: number,
  vel: number,
  min: number,
  max: number,
  restitution = 0.92,
  spring = 0.18,
): { pos: number; vel: number } {
  if (pos < min) {
    return { pos: min, vel: Math.abs(vel) * restitution + (min - pos) * spring };
  }
  if (pos > max) {
    return { pos: max, vel: -Math.abs(vel) * restitution - (pos - max) * spring };
  }
  return { pos, vel };
}

type DragState = {
  id: StayBubbleId;
  pointerId: number;
  offsetX: number;
  offsetY: number;
  lastX: number;
  lastY: number;
  lastT: number;
  moved: boolean;
};

export function StayFloatField({
  openIds,
  onOpen,
  onClose,
  stayId,
  onBadgeEarn,
}: {
  openIds: ReadonlySet<StayBubbleId>;
  /** Release from dock → open section */
  onOpen: (id: StayBubbleId) => void;
  /** Dock back into title slot → close section */
  onClose: (id: StayBubbleId) => void;
  stayId?: string;
  onBadgeEarn?: (id: StayBubbleId) => void;
}) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const bubblesRef = useRef<BubbleState[]>([]);
  const dragRef = useRef<DragState | null>(null);
  const rafRef = useRef(0);
  const reducedMotion = useRef(false);
  const slotCacheRef = useRef<Map<StayBubbleId, { x: number; y: number }>>(
    new Map(),
  );

  const [bubbles, setBubbles] = useState<BubbleState[]>([]);
  const [draggingId, setDraggingId] = useState<StayBubbleId | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [readyToSeed, setReadyToSeed] = useState(false);
  const [fieldWidth, setFieldWidth] = useState(390);

  const undockedCount = useMemo(
    () => bubbles.filter((b) => b.visible && !b.docked).length,
    [bubbles],
  );

  useEffect(() => {
    // Ensure stay store is readable before seed (client only)
    if (stayId) getHouseRewardState(stayId);
    setReadyToSeed(true);
  }, [stayId]);

  useEffect(() => {
    const stage = fieldRef.current?.closest(".stay-stage") as HTMLElement | null;
    const pad = `${fieldExtraHeight(undockedCount, fieldWidth)}px`;
    stage?.style.setProperty("--stay-extra-pad", pad);
    fieldRef.current?.style.setProperty("--stay-extra-pad", pad);
  }, [undockedCount, fieldWidth]);

  const syncBubbles = useCallback((next: BubbleState[]) => {
    bubblesRef.current = next;
    setBubbles(next);
  }, []);

  const refreshSlots = useCallback((field: HTMLElement) => {
    const { width, height } = field.getBoundingClientRect();
    const w = Math.max(width, 280);
    const h = Math.max(height, 360);
    const map = new Map<StayBubbleId, { x: number; y: number }>();
    BUBBLE_DEFS.forEach((def, i) => {
      map.set(def.id, slotPosition(field, def.id, w, h, i));
    });
    slotCacheRef.current = map;
    return { w, h, map };
  }, []);

  useEffect(() => {
    if (!readyToSeed) return;
    reducedMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const el = fieldRef.current;
    if (!el) return;

    const timers: number[] = [];
    const reduce = reducedMotion.current;

    const place = () => {
      const { w, h, map } = refreshSlots(el);
      setFieldWidth(w);
      const prev = bubblesRef.current;
      if (!prev.length) {
        syncBubbles(seedBubbles(el, w, h));
        return;
      }
      syncBubbles(
        prev.map((b) => {
          const slot = map.get(b.id);
          if (!slot) return b;
          if (b.docked) {
            return { ...b, x: slot.x, y: slot.y, vx: 0, vy: 0 };
          }
          const maxX = Math.max(4, w - BUBBLE_DIAMETER - 4);
          const maxY = Math.max(4, h - BUBBLE_DIAMETER - 4);
          const bx = bounceInside(b.x, b.vx, 4, maxX);
          const by = bounceInside(b.y, b.vy, 4, maxY);
          return { ...b, x: bx.pos, y: by.pos, vx: bx.vel, vy: by.vel };
        }),
      );
    };

    place();
    requestAnimationFrame(place);
    const ro = new ResizeObserver(place);
    ro.observe(el);
    const stage = el.closest(".stay-stage");
    if (stage) ro.observe(stage);

    BUBBLE_DEFS.forEach((def) => {
      const delay = reduce
        ? def.waveIndex * 25
        : WAVE_DELAY_MS[def.wave] + def.waveIndex * WITHIN_WAVE_MS;
      timers.push(
        window.setTimeout(() => {
          syncBubbles(
            bubblesRef.current.map((b) =>
              b.id === def.id ? { ...b, visible: true } : b,
            ),
          );
        }, delay),
      );
    });

    const doneAt = reduce ? 200 : WAVE_DELAY_MS[3] + 3 * WITHIN_WAVE_MS + 80;
    timers.push(window.setTimeout(() => setIntroDone(true), doneAt));
    timers.push(
      window.setTimeout(() => setIntroDone(true), reduce ? 300 : INTRO_FAILSAFE_MS),
    );

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      ro.disconnect();
    };
  }, [readyToSeed, refreshSlots, syncBubbles]);

  // Physics only for undocked bubbles
  useEffect(() => {
    if (reducedMotion.current || !introDone) return;

    const tick = () => {
      const el = fieldRef.current;
      if (!el) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const { width, height } = el.getBoundingClientRect();
      if (width < 40 || height < 40) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const drag = dragRef.current;
      let changed = false;
      const next = bubblesRef.current.map((b) => {
        if (!b.visible || b.docked || drag?.id === b.id) return b;
        let { x, y, vx, vy, r } = b;

        for (const other of bubblesRef.current) {
          if (
            !other.visible ||
            other.docked ||
            other.id === b.id ||
            drag?.id === other.id
          ) {
            continue;
          }
          const dx = x + r - (other.x + other.r);
          const dy = y + r - (other.y + other.r);
          const dist = Math.hypot(dx, dy) || 0.01;
          const min = r + other.r + 4;
          if (dist < min) {
            const push = ((min - dist) / min) * 0.07;
            vx += (dx / dist) * push;
            vy += (dy / dist) * push;
          }
        }

        x += vx;
        y += vy;
        const maxX = Math.max(4, width - BUBBLE_DIAMETER - 4);
        const maxY = Math.max(4, height - BUBBLE_DIAMETER - 4);
        const bx = bounceInside(x, vx, 4, maxX);
        const by = bounceInside(y, vy, 4, maxY);
        x = bx.pos;
        vx = bx.vel;
        y = by.pos;
        vy = by.vel;

        const speed = Math.hypot(vx, vy);
        if (speed > 1.2) {
          vx *= 0.96;
          vy *= 0.96;
        } else if (speed < 0.12) {
          vx += (Math.random() - 0.5) * 0.04;
          vy += (Math.random() - 0.5) * 0.04;
        }

        if (x !== b.x || y !== b.y || vx !== b.vx || vy !== b.vy) {
          changed = true;
          return { ...b, x, y, vx, vy };
        }
        return b;
      });
      if (changed) {
        bubblesRef.current = next;
        setBubbles(next);
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [introDone]);

  const releaseFromDock = useCallback(
    (id: StayBubbleId) => {
      const bubble = bubblesRef.current.find((b) => b.id === id);
      if (!bubble?.visible || !bubble.docked) return;

      const angle = Math.PI * 0.9 + Math.random() * 0.4;
      const impulse = reducedMotion.current ? 0 : 0.55;
      syncBubbles(
        bubblesRef.current.map((b) =>
          b.id === id
            ? {
                ...b,
                docked: false,
                vx: Math.cos(angle) * impulse,
                vy: Math.sin(angle) * impulse * 0.4,
              }
            : b,
        ),
      );
      onOpen(id);
      onBadgeEarn?.(id);
    },
    [onBadgeEarn, onOpen, syncBubbles],
  );

  const tryDock = useCallback(
    (id: StayBubbleId) => {
      const el = fieldRef.current;
      const bubble = bubblesRef.current.find((b) => b.id === id);
      if (!el || !bubble || bubble.docked) return false;

      refreshSlots(el);
      const slot = slotCacheRef.current.get(id);
      if (!slot) return false;

      const cx = bubble.x + bubble.r;
      const cy = bubble.y + bubble.r;
      const sx = slot.x + BUBBLE_R;
      const sy = slot.y + BUBBLE_R;
      const dist = Math.hypot(cx - sx, cy - sy);
      if (dist > DOCK_SNAP_PX) return false;

      syncBubbles(
        bubblesRef.current.map((b) =>
          b.id === id
            ? { ...b, docked: true, x: slot.x, y: slot.y, vx: 0, vy: 0 }
            : b,
        ),
      );
      onClose(id);
      return true;
    },
    [onClose, refreshSlots, syncBubbles],
  );

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, id: StayBubbleId) => {
      const bubble = bubblesRef.current.find((b) => b.id === id);
      if (!bubble?.visible) return;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      const rect = e.currentTarget.getBoundingClientRect();
      dragRef.current = {
        id,
        pointerId: e.pointerId,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        lastX: e.clientX,
        lastY: e.clientY,
        lastT: performance.now(),
        moved: false,
      };
      setDraggingId(id);
    },
    [],
  );

  const onPointerMove = useCallback((e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const bubble = bubblesRef.current.find((b) => b.id === drag.id);
    if (!bubble) return;

    // Dragging a docked bubble starts a release once moved enough
    if (bubble.docked) {
      if (Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY) > 10) {
        drag.moved = true;
        releaseFromDock(drag.id);
      }
      return;
    }

    const el = fieldRef.current;
    if (!el) return;
    const field = el.getBoundingClientRect();
    let x = e.clientX - field.left - drag.offsetX;
    let y = e.clientY - field.top - drag.offsetY;
    const slack = 20;
    x = Math.max(4 - slack, Math.min(field.width - BUBBLE_DIAMETER - 4 + slack, x));
    y = Math.max(4 - slack, Math.min(field.height - BUBBLE_DIAMETER - 4 + slack, y));
    const now = performance.now();
    const dt = Math.max(16, now - drag.lastT);
    const vx = ((e.clientX - drag.lastX) / dt) * 12;
    const vy = ((e.clientY - drag.lastY) / dt) * 12;
    if (Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY) > 10) {
      drag.moved = true;
    }
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastT = now;
    syncBubbles(
      bubblesRef.current.map((b) =>
        b.id === drag.id ? { ...b, x, y, vx, vy, docked: false } : b,
      ),
    );
  }, [releaseFromDock, syncBubbles]);

  const endDrag = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, id: StayBubbleId) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== id) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      const wasTap = !drag.moved;
      dragRef.current = null;
      setDraggingId(null);

      const bubble = bubblesRef.current.find((b) => b.id === id);
      if (!bubble) return;

      if (bubble.docked) {
        if (wasTap) releaseFromDock(id);
        return;
      }

      // Try snap-dock to close; otherwise leave floating
      if (!tryDock(id)) {
        const el = fieldRef.current;
        if (el) {
          const { width, height } = el.getBoundingClientRect();
          const maxX = Math.max(4, width - BUBBLE_DIAMETER - 4);
          const maxY = Math.max(4, height - BUBBLE_DIAMETER - 4);
          const bx = bounceInside(bubble.x, bubble.vx, 4, maxX, 1.05, 0.3);
          const by = bounceInside(bubble.y, bubble.vy, 4, maxY, 1.05, 0.3);
          syncBubbles(
            bubblesRef.current.map((b) =>
              b.id === id
                ? { ...b, x: bx.pos, y: by.pos, vx: bx.vel, vy: by.vel }
                : b,
            ),
          );
        }
      }
    },
    [releaseFromDock, syncBubbles, tryDock],
  );

  const extraPad = fieldExtraHeight(undockedCount, fieldWidth);

  return (
    <div
      ref={fieldRef}
      className="stay-float-field stay-float-field--dock"
      style={
        {
          "--stay-extra-pad": `${extraPad}px`,
          minHeight: `calc(100% + ${extraPad}px)`,
        } as CSSProperties
      }
      aria-label="Stay bubbles — tap to release, drag back to dock and close"
    >
      <p className="stay-float-field__hint type-caption">
        {!introDone
          ? "Stay controls lining up…"
          : undockedCount === 0
            ? "Tap a bubble to open · drag back to close"
            : `Drag a bubble back to its slot to close · ${undockedCount} out`}
      </p>

      {bubbles.map((b) => {
        const sectionOpen = openIds.has(b.id);
        const pointerDown = draggingId === b.id;
        return (
          <button
            key={b.id}
            type="button"
            className={[
              "stay-bubble",
              b.docked ? "stay-bubble--docked" : "stay-bubble--draggable",
              toneClass[b.tone],
              b.visible ? "stay-bubble--in" : "stay-bubble--out",
              pointerDown ? "stay-bubble--active" : "",
              !b.docked && pointerDown ? "stay-bubble--dragging" : "",
              sectionOpen && !b.docked ? "stay-bubble--pressed" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{
              width: BUBBLE_DIAMETER,
              height: BUBBLE_DIAMETER,
              transform: `translate3d(${b.x}px, ${b.y}px, 0)`,
              zIndex: pointerDown || (!b.docked && sectionOpen) ? 28 : b.docked ? 14 : 12,
              ["--pop-delay" as string]: `${b.waveIndex * 30}ms`,
            }}
            aria-label={
              b.docked
                ? `Open ${b.label}`
                : `Drag ${b.label} back to its slot to close`
            }
            aria-hidden={!b.visible}
            tabIndex={b.visible ? 0 : -1}
            aria-expanded={sectionOpen}
            disabled={!b.visible}
            onPointerDown={(e) => onPointerDown(e, b.id)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e, b.id)}
            onPointerCancel={(e) => endDrag(e, b.id)}
          >
            <span className="stay-bubble__label">{b.peek}</span>
          </button>
        );
      })}
    </div>
  );
}
