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

type BubbleTone = "clay" | "sage" | "peach" | "lavender" | "sand" | "rose";
type BubbleSize = "xl" | "lg" | "md" | "sm";

type BubbleDef = {
  id: StayBubbleId;
  label: string;
  /** Compact peek while closed */
  peek: string;
  size: BubbleSize;
  tone: BubbleTone;
  /** Stagger wave: 0 first, then 1, 2, 3 */
  wave: number;
  /** Index within wave for fine stagger */
  waveIndex: number;
};

type BubbleState = BubbleDef & {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  visible: boolean;
};

const SIZE_PX: Record<BubbleSize, number> = {
  xl: 108,
  lg: 90,
  md: 74,
  sm: 62,
};

/** Wave 0: Doors, Bed, Check-out → 1: Reception → 2: House → 3: rest */
const BUBBLE_DEFS: BubbleDef[] = [
  {
    id: "doors",
    label: "Doors & keys",
    peek: "Doors",
    size: "xl",
    tone: "clay",
    wave: 0,
    waveIndex: 0,
  },
  {
    id: "bed",
    label: "Your bed",
    peek: "Bed",
    size: "lg",
    tone: "peach",
    wave: 0,
    waveIndex: 1,
  },
  {
    id: "checkout",
    label: "Check-out",
    peek: "Out",
    size: "lg",
    tone: "lavender",
    wave: 0,
    waveIndex: 2,
  },
  {
    id: "reception",
    label: "Reception",
    peek: "Desk",
    size: "md",
    tone: "sand",
    wave: 1,
    waveIndex: 0,
  },
  {
    id: "house",
    label: "House rules",
    peek: "House",
    size: "md",
    tone: "sand",
    wave: 2,
    waveIndex: 0,
  },
  {
    id: "wifi",
    label: "Wi-Fi",
    peek: "Wi-Fi",
    size: "md",
    tone: "sage",
    wave: 3,
    waveIndex: 0,
  },
  {
    id: "daily",
    label: "Daily",
    peek: "Daily",
    size: "sm",
    tone: "sage",
    wave: 3,
    waveIndex: 1,
  },
  {
    id: "map",
    label: "Map",
    peek: "Map",
    size: "sm",
    tone: "peach",
    wave: 3,
    waveIndex: 2,
  },
  {
    id: "emergency",
    label: "Emergency",
    peek: "Help",
    size: "sm",
    tone: "rose",
    wave: 3,
    waveIndex: 3,
  },
];

const WAVE_DELAY_MS = [0, 900, 1500, 2100];
const WITHIN_WAVE_MS = 220;

const toneClass: Record<BubbleTone, string> = {
  clay: "stay-bubble--clay",
  sage: "stay-bubble--sage",
  peach: "stay-bubble--peach",
  lavender: "stay-bubble--lavender",
  sand: "stay-bubble--sand",
  rose: "stay-bubble--rose",
};

function freedomFromOpened(count: number, total: number): number {
  // 0 → 1 range as more unique bubbles are opened
  return Math.min(1, count / Math.max(1, total));
}

function fieldExtraHeight(freedom: number): number {
  return Math.round(freedom * 280);
}

function seedPositions(
  width: number,
  height: number,
  freedom: number,
): BubbleState[] {
  const usableH = Math.max(height, 320) + fieldExtraHeight(freedom) * 0.35;
  return BUBBLE_DEFS.map((def, i) => {
    const r = SIZE_PX[def.size] / 2;
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = Math.min(
      width - r * 2 - 8,
      Math.max(8, width * (0.08 + col * 0.3) + (i % 2) * 14 - r),
    );
    const y = Math.min(
      usableH - r * 2 - 8,
      Math.max(48, 48 + row * (usableH * 0.18) + (col % 2) * 16),
    );
    const angle = (i * 1.7) % (Math.PI * 2);
    const base = 0.08 + freedom * 0.35;
    return {
      ...def,
      r,
      x,
      y,
      vx: Math.cos(angle) * base,
      vy: Math.sin(angle) * base,
      visible: false,
    };
  });
}

/** Visual half-width used for wall collisions (checkout can grow wider). */
function bubbleHalfWidth(b: BubbleState, checkoutExpanded: boolean): number {
  if (b.id === "checkout" && checkoutExpanded) {
    return Math.max(b.r, 64);
  }
  return b.r;
}

/**
 * Elastic wall bounce: clamp inside the field and fire an inward impulse
 * proportional to how far the bubble tried to leave bounds.
 */
function bounceInside(
  pos: number,
  vel: number,
  min: number,
  max: number,
  restitution = 0.92,
  spring = 0.18,
): { pos: number; vel: number } {
  if (pos < min) {
    const overflow = min - pos;
    return {
      pos: min,
      vel: Math.abs(vel) * restitution + overflow * spring,
    };
  }
  if (pos > max) {
    const overflow = pos - max;
    return {
      pos: max,
      vel: -Math.abs(vel) * restitution - overflow * spring,
    };
  }
  // Soft spring near walls so bubbles don't sit clipped at the edge
  const edge = 10;
  if (pos < min + edge && vel < 0.05) {
    return { pos, vel: vel + (min + edge - pos) * 0.012 };
  }
  if (pos > max - edge && vel > -0.05) {
    return { pos, vel: vel - (pos - (max - edge)) * 0.012 };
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
  onToggle,
}: {
  openIds: ReadonlySet<StayBubbleId>;
  onToggle: (id: StayBubbleId) => void;
}) {
  const fieldRef = useRef<HTMLDivElement>(null);
  const bubblesRef = useRef<BubbleState[]>([]);
  const dragRef = useRef<DragState | null>(null);
  const rafRef = useRef(0);
  const freedomRef = useRef(0);
  const checkoutExpandedRef = useRef(false);
  const reducedMotion = useRef(false);

  const [bubbles, setBubbles] = useState<BubbleState[]>([]);
  const [draggingId, setDraggingId] = useState<StayBubbleId | null>(null);
  const [openedIds, setOpenedIds] = useState<Set<StayBubbleId>>(() => new Set());
  const [checkoutExpanded, setCheckoutExpanded] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  checkoutExpandedRef.current = checkoutExpanded;

  const freedom = useMemo(
    () => freedomFromOpened(openedIds.size, BUBBLE_DEFS.length),
    [openedIds],
  );
  freedomRef.current = freedom;

  // Unlock vertical space on the stage as more bubbles are opened
  useEffect(() => {
    const stage = fieldRef.current?.closest(".stay-stage") as HTMLElement | null;
    const pad = `${fieldExtraHeight(freedom)}px`;
    stage?.style.setProperty("--stay-extra-pad", pad);
    if (fieldRef.current) {
      fieldRef.current.style.setProperty("--stay-extra-pad", pad);
      fieldRef.current.style.setProperty("--stay-freedom", String(freedom));
    }
  }, [freedom]);

  // Seed + progressive field height via CSS variable
  useEffect(() => {
    reducedMotion.current = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    const el = fieldRef.current;
    if (!el) return;

    const place = () => {
      const { width, height } = el.getBoundingClientRect();
      const next = seedPositions(
        Math.max(width, 280),
        Math.max(height, 360),
        freedomRef.current,
      );
      // Preserve visibility + velocities if already running
      const prev = bubblesRef.current;
      const checkoutWide = checkoutExpandedRef.current;
      const merged = next.map((b) => {
        const old = prev.find((p) => p.id === b.id);
        if (!old) return b;
        const hw = bubbleHalfWidth(old, checkoutWide);
        const maxX = Math.max(4, width - hw * 2 - 4);
        const maxY = Math.max(4, height - old.r * 2 - 4);
        // Re-clamp after resize so nothing sits cut off at the edge
        const bx = bounceInside(old.x, old.vx, 4, maxX);
        const by = bounceInside(old.y, old.vy, 4, maxY);
        return {
          ...b,
          x: bx.pos,
          y: by.pos,
          vx: bx.vel,
          vy: by.vel,
          visible: old.visible,
        };
      });
      bubblesRef.current = merged.length && prev.length ? merged : next;
      setBubbles([...bubblesRef.current]);
    };

    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Staggered pop-in waves
  useEffect(() => {
    const timers: number[] = [];
    const reduce = reducedMotion.current;

    BUBBLE_DEFS.forEach((def) => {
      const delay = reduce
        ? 0
        : WAVE_DELAY_MS[def.wave] + def.waveIndex * WITHIN_WAVE_MS;

      timers.push(
        window.setTimeout(() => {
          bubblesRef.current = bubblesRef.current.map((b) =>
            b.id === def.id ? { ...b, visible: true } : b,
          );
          setBubbles([...bubblesRef.current]);

          if (def.id === "checkout") {
            window.setTimeout(
              () => setCheckoutExpanded(true),
              reduce ? 0 : 280,
            );
          }
        }, delay),
      );
    });

    const lastWave = WAVE_DELAY_MS[3] + 3 * WITHIN_WAVE_MS + 400;
    timers.push(
      window.setTimeout(() => setIntroDone(true), reduce ? 0 : lastWave),
    );

    return () => timers.forEach((t) => window.clearTimeout(t));
  }, []);

  // Physics loop — amplitude scales with freedom; walls bounce elastically
  useEffect(() => {
    if (reducedMotion.current) return;

    const tick = () => {
      const el = fieldRef.current;
      if (!el) {
        rafRef.current = requestAnimationFrame(tick);
        return;
      }
      const { width, height } = el.getBoundingClientRect();
      const drag = dragRef.current;
      const free = freedomRef.current;
      const checkoutWide = checkoutExpandedRef.current;
      const maxSpeed = 0.35 + free * 1.4;
      const wander = 0.02 + free * 0.06;
      let changed = false;

      const next = bubblesRef.current.map((b) => {
        if (!b.visible || drag?.id === b.id) return b;
        let { x, y, vx, vy, r } = b;
        const hw = bubbleHalfWidth(b, checkoutWide);

        for (const other of bubblesRef.current) {
          if (!other.visible || other.id === b.id || drag?.id === other.id) {
            continue;
          }
          const ohw = bubbleHalfWidth(other, checkoutWide);
          const dx = x + hw - (other.x + ohw);
          const dy = y + r - (other.y + other.r);
          const dist = Math.hypot(dx, dy) || 0.01;
          const min = hw + ohw + 4;
          if (dist < min) {
            const push = ((min - dist) / min) * (0.06 + free * 0.06);
            vx += (dx / dist) * push;
            vy += (dy / dist) * push;
          }
        }

        x += vx;
        y += vy;

        const maxX = Math.max(4, width - hw * 2 - 4);
        const maxY = Math.max(4, height - r * 2 - 4);
        const bouncedX = bounceInside(x, vx, 4, maxX);
        const bouncedY = bounceInside(y, vy, 4, maxY);
        x = bouncedX.pos;
        vx = bouncedX.vel;
        y = bouncedY.pos;
        vy = bouncedY.vel;

        const speed = Math.hypot(vx, vy);
        if (speed > maxSpeed) {
          vx *= 0.97;
          vy *= 0.97;
        } else if (speed < 0.08 + free * 0.1) {
          vx += (Math.random() - 0.5) * wander;
          vy += (Math.random() - 0.5) * wander;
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
  }, []);

  const onPointerDown = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, id: StayBubbleId) => {
      const bubble = bubblesRef.current.find((b) => b.id === id);
      if (!bubble?.visible) return;
      e.currentTarget.setPointerCapture(e.pointerId);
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
    const el = fieldRef.current;
    if (!el) return;
    const field = el.getBoundingClientRect();
    const bubble = bubblesRef.current.find((b) => b.id === drag.id);
    if (!bubble) return;
    const hw = bubbleHalfWidth(bubble, checkoutExpandedRef.current);
    // Allow slight overshoot while dragging — release will spring back
    let x = e.clientX - field.left - drag.offsetX;
    let y = e.clientY - field.top - drag.offsetY;
    const slack = 28;
    x = Math.max(4 - slack, Math.min(field.width - hw * 2 - 4 + slack, x));
    y = Math.max(4 - slack, Math.min(field.height - bubble.r * 2 - 4 + slack, y));
    const now = performance.now();
    const dt = Math.max(16, now - drag.lastT);
    const fling = 10 + freedomRef.current * 10;
    const vx = ((e.clientX - drag.lastX) / dt) * fling;
    const vy = ((e.clientY - drag.lastY) / dt) * fling;
    if (Math.hypot(e.clientX - drag.lastX, e.clientY - drag.lastY) > 4) {
      drag.moved = true;
    }
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastT = now;
    bubblesRef.current = bubblesRef.current.map((b) =>
      b.id === drag.id ? { ...b, x, y, vx, vy } : b,
    );
    setBubbles(bubblesRef.current);
  }, []);

  const endDrag = useCallback(
    (e: ReactPointerEvent<HTMLButtonElement>, id: StayBubbleId) => {
      const drag = dragRef.current;
      if (!drag || drag.id !== id) return;
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        /* already released */
      }
      const wasTap = !drag.moved;
      dragRef.current = null;
      setDraggingId(null);

      // Spring back into frame if released outside / near the edge
      const el = fieldRef.current;
      const bubble = bubblesRef.current.find((b) => b.id === id);
      if (el && bubble) {
        const { width, height } = el.getBoundingClientRect();
        const hw = bubbleHalfWidth(bubble, checkoutExpandedRef.current);
        const maxX = Math.max(4, width - hw * 2 - 4);
        const maxY = Math.max(4, height - bubble.r * 2 - 4);
        const bx = bounceInside(bubble.x, bubble.vx, 4, maxX, 1.05, 0.32);
        const by = bounceInside(bubble.y, bubble.vy, 4, maxY, 1.05, 0.32);
        bubblesRef.current = bubblesRef.current.map((b) =>
          b.id === id
            ? { ...b, x: bx.pos, y: by.pos, vx: bx.vel, vy: by.vel }
            : b,
        );
        setBubbles([...bubblesRef.current]);
      }

      if (wasTap) {
        setOpenedIds((prev) => {
          if (prev.has(id)) return prev;
          const next = new Set(prev);
          next.add(id);
          return next;
        });
        onToggle(id);
      }
    },
    [onToggle],
  );

  const extraPad = fieldExtraHeight(freedom);

  return (
    <div
      ref={fieldRef}
      className="stay-float-field"
      style={
        {
          "--stay-freedom": String(freedom),
          "--stay-extra-pad": `${extraPad}px`,
          minHeight: `calc(100% + ${extraPad}px)`,
        } as CSSProperties
      }
      aria-label="Floating stay topics — drag aside or tap to open"
    >
      <p className="stay-float-field__hint type-caption">
        {introDone
          ? openedIds.size > 0
            ? `Opened ${openedIds.size} of ${BUBBLE_DEFS.length} · more room to drift`
            : "Drag bubbles aside · tap to open"
          : "Your stay essentials are arriving…"}
      </p>

      {bubbles.map((b) => {
        const showFullCheckout =
          b.id === "checkout" && (checkoutExpanded || openedIds.has("checkout"));
        const label = showFullCheckout
          ? "Check-out"
          : b.visible
            ? b.peek
            : "";
        const pressed = openIds.has(b.id);

        return (
          <button
            key={b.id}
            type="button"
            className={[
              "stay-bubble",
              "stay-bubble--draggable",
              toneClass[b.tone],
              b.visible ? "stay-bubble--in" : "stay-bubble--out",
              b.id === "checkout" && showFullCheckout
                ? "stay-bubble--label-expand"
                : "",
              draggingId === b.id ? "stay-bubble--dragging" : "",
              pressed ? "stay-bubble--pressed" : "",
              openedIds.has(b.id) && !pressed ? "stay-bubble--visited" : "",
            ]
              .filter(Boolean)
              .join(" ")}
            style={{
              width: showFullCheckout ? Math.max(b.r * 2, 128) : b.r * 2,
              height: b.r * 2,
              transform: `translate3d(${b.x}px, ${b.y}px, 0)`,
              zIndex: draggingId === b.id || pressed ? 20 : 5,
              ["--pop-delay" as string]: `${b.waveIndex * 40}ms`,
            }}
            aria-label={b.label}
            aria-hidden={!b.visible}
            tabIndex={b.visible ? 0 : -1}
            aria-expanded={pressed}
            disabled={!b.visible}
            onPointerDown={(e) => onPointerDown(e, b.id)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e, b.id)}
            onPointerCancel={(e) => endDrag(e, b.id)}
          >
            <span
              className={`stay-bubble__label ${
                b.id === "checkout" && showFullCheckout
                  ? "stay-bubble__label--expand"
                  : ""
              }`}
            >
              {label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

