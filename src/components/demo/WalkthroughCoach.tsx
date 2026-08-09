"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { WalkthroughSpotlight } from "@/components/demo/WalkthroughSpotlight";

type Offset = { x: number; y: number };

const ZERO: Offset = { x: 0, y: 0 };
const GAP = 14;
const EDGE = 10;
const SPOT_PAD = 12;

/** CSS bottom inset that clears a visible guest/staff dock. */
function dockClearance(): string {
  const docks = document.querySelectorAll<HTMLElement>(
    ".guest-nav--dock, .staff-nav--dock",
  );
  let top: number | null = null;
  for (const dock of docks) {
    const style = window.getComputedStyle(dock);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const r = dock.getBoundingClientRect();
    if (r.height < 8 || r.width < 8) continue;
    top = top === null ? r.top : Math.min(top, r.top);
  }
  if (top === null) {
    return "calc(0.85rem + env(safe-area-inset-bottom, 0px))";
  }
  return `${Math.max(12, window.innerHeight - top + 10)}px`;
}

function spotlightRect(target: string | null | undefined): DOMRect | null {
  if (!target) return null;
  const el = document.querySelector(
    `[data-tour="${CSS.escape(target)}"]`,
  ) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 8 || r.height < 8) return null;
  return new DOMRect(
    r.left - SPOT_PAD,
    r.top - SPOT_PAD,
    r.width + SPOT_PAD * 2,
    r.height + SPOT_PAD * 2,
  );
}

function overlapArea(a: DOMRect, b: DOMRect): number {
  const left = Math.max(a.left, b.left);
  const right = Math.min(a.right, b.right);
  const top = Math.max(a.top, b.top);
  const bottom = Math.min(a.bottom, b.bottom);
  const w = right - left;
  const h = bottom - top;
  if (w <= 0 || h <= 0) return 0;
  return w * h;
}

/** Natural (offset 0) card rect — undo the current translate without
 *  mutating DOM (mutating transform was retriggering scroll/layout loops). */
function naturalCardRect(card: HTMLElement, current: Offset): DOMRect {
  const r = card.getBoundingClientRect();
  return new DOMRect(r.left - current.x, r.top - current.y, r.width, r.height);
}

function rectAt(natural: DOMRect, offset: Offset): DOMRect {
  return new DOMRect(
    natural.left + offset.x,
    natural.top + offset.y,
    natural.width,
    natural.height,
  );
}

function clampOffset(natural: DOMRect, offset: Offset): Offset {
  const next = rectAt(natural, offset);
  let { x, y } = offset;

  if (next.left < EDGE) x += EDGE - next.left;
  if (next.right > window.innerWidth - EDGE) {
    x -= next.right - (window.innerWidth - EDGE);
  }
  if (next.top < EDGE) y += EDGE - next.top;
  if (next.bottom > window.innerHeight - EDGE) {
    y -= next.bottom - (window.innerHeight - EDGE);
  }

  return { x, y };
}

/**
 * Pick a translate offset so the coach sits clear of the spotlight.
 * Default is bottom-docked (0,0). If that covers the target, flip to top
 * (or nudge away from the spot).
 */
function autoOffset(
  card: HTMLElement,
  current: Offset,
  target: string | null | undefined,
): Offset {
  const natural = naturalCardRect(card, current);
  if (natural.width < 8 || natural.height < 8) return ZERO;

  const spot = spotlightRect(target);
  const atBottom = clampOffset(natural, ZERO);

  if (!spot) return atBottom;

  const bottomRect = rectAt(natural, atBottom);
  const bottomOverlap = overlapArea(bottomRect, spot);

  const yToTop = EDGE - natural.top;
  const atTop = clampOffset(natural, { x: 0, y: yToTop });
  const topOverlap = overlapArea(rectAt(natural, atTop), spot);

  if (bottomOverlap <= 1) return atBottom;
  if (topOverlap < bottomOverlap) return atTop;

  const coachMid = bottomRect.top + bottomRect.height / 2;
  const spotMid = spot.top + spot.height / 2;
  const needed =
    coachMid < spotMid
      ? spot.top - GAP - bottomRect.bottom
      : spot.bottom + GAP - bottomRect.top;
  const nudged = clampOffset(natural, { x: 0, y: needed });
  const nudgedOverlap = overlapArea(rectAt(natural, nudged), spot);

  const candidates: { offset: Offset; overlap: number }[] = [
    { offset: atBottom, overlap: bottomOverlap },
    { offset: atTop, overlap: topOverlap },
    { offset: nudged, overlap: nudgedOverlap },
  ];
  candidates.sort((a, b) => a.overlap - b.overlap);
  return candidates[0]!.offset;
}

export function WalkthroughCoach({
  title,
  body,
  stepIndex,
  stepCount,
  pin,
  spotlight,
  isFirst,
  isLast,
  busy,
  error,
  onBack,
  onNext,
  onEnd,
  onReplay,
}: {
  title: string;
  body: string;
  stepIndex: number;
  stepCount: number;
  pin?: string;
  spotlight?: string | null;
  isFirst: boolean;
  isLast: boolean;
  busy: boolean;
  error?: string | null;
  onBack: () => void;
  onNext: () => void;
  onEnd: () => void;
  onReplay: () => void;
}) {
  const [, startEnd] = useTransition();
  const [mounted, setMounted] = useState(false);
  const [offset, setOffset] = useState<Offset>(ZERO);
  const [dragging, setDragging] = useState(false);
  const [bottom, setBottom] = useState(
    "calc(0.85rem + env(safe-area-inset-bottom, 0px))",
  );
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const userMovedRef = useRef(false);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
  } | null>(null);
  const offsetRef = useRef(offset);
  offsetRef.current = offset;

  useEffect(() => {
    setMounted(true);
  }, []);

  const place = useCallback(() => {
    if (userMovedRef.current || dragRef.current) return;
    const card = cardRef.current;
    const root = rootRef.current;
    if (!card || !root) return;
    const nextBottom = dockClearance();
    // Apply before measure so natural rect matches the dock clearance.
    if (root.style.bottom !== nextBottom) {
      root.style.bottom = nextBottom;
    }
    const next = autoOffset(card, offsetRef.current, spotlight);
    const prev = offsetRef.current;
    const sameOffset = prev.x === next.x && prev.y === next.y;
    offsetRef.current = next;
    setBottom((b) => (b === nextBottom ? b : nextBottom));
    if (!sameOffset) setOffset(next);
  }, [spotlight]);

  // New step → drop any manual drag and re-seat clear of the spotlight.
  useLayoutEffect(() => {
    if (!mounted) return;
    userMovedRef.current = false;
    place();
  }, [mounted, stepIndex, spotlight, title, body, pin, place]);

  // Spotlight / layout can settle after route change — retry briefly.
  // Avoid scroll listeners: they re-enter place() via spotlight scrollIntoView
  // and can lock the tab in a setState loop on mobile.
  useEffect(() => {
    if (!mounted) return;
    const timers = [80, 200, 400, 700].map((ms) =>
      window.setTimeout(() => place(), ms),
    );
    const onResize = () => place();
    window.addEventListener("resize", onResize);
    return () => {
      for (const id of timers) window.clearTimeout(id);
      window.removeEventListener("resize", onResize);
    };
  }, [mounted, stepIndex, spotlight, place]);

  const onHandlePointerDown = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const handle = e.currentTarget;
      handle.setPointerCapture(e.pointerId);
      dragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        originX: offsetRef.current.x,
        originY: offsetRef.current.y,
      };
      userMovedRef.current = true;
      setDragging(true);
    },
    [],
  );

  const onHandlePointerMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== e.pointerId) return;
      const next = {
        x: drag.originX + (e.clientX - drag.startX),
        y: drag.originY + (e.clientY - drag.startY),
      };
      offsetRef.current = next;
      setOffset(next);
    },
    [],
  );

  const endDrag = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    dragRef.current = null;
    setDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  }, []);

  const coach = (
    <div
      ref={rootRef}
      className={`walkthrough-coach${dragging ? " is-dragging" : ""}`}
      role="dialog"
      aria-label="App walkthrough"
      style={{
        bottom,
        transform: `translate(${offset.x}px, ${offset.y}px)`,
      }}
    >
      <div ref={cardRef} className="walkthrough-coach__card">
        <div
          className="walkthrough-coach__handle"
          onPointerDown={onHandlePointerDown}
          onPointerMove={onHandlePointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          role="separator"
          aria-label="Drag walkthrough card"
          title="Drag to move"
        >
          <span className="walkthrough-coach__handle-bar" aria-hidden />
        </div>
        <div className="walkthrough-coach__meta">
          <p className="walkthrough-coach__eyebrow">Walkthrough</p>
          <p className="walkthrough-coach__count" aria-live="polite">
            {stepIndex + 1} / {stepCount}
          </p>
        </div>
        <div key={stepIndex} className="walkthrough-coach__copy">
          <h2 className="walkthrough-coach__title">{title}</h2>
          <p className="walkthrough-coach__body">{body}</p>
          {pin ? (
            <p className="walkthrough-coach__pin" aria-label="Phone unlock code">
              Code <code>{pin}</code>
            </p>
          ) : null}
        </div>
        {error ? (
          <p className="walkthrough-coach__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="walkthrough-coach__actions">
          <button
            type="button"
            className="walkthrough-coach__link"
            data-walkthrough-allow
            disabled={busy}
            onClick={() => {
              startEnd(() => {
                onEnd();
              });
            }}
          >
            End
          </button>
          <div className="walkthrough-coach__nav">
            {!isFirst ? (
              <button
                type="button"
                className="walkthrough-coach__btn"
                disabled={busy}
                onClick={onBack}
              >
                Back
              </button>
            ) : (
              <span className="walkthrough-coach__spacer" />
            )}
            {isLast ? (
              <button
                type="button"
                className="walkthrough-coach__btn walkthrough-coach__btn--primary"
                disabled={busy}
                onClick={onReplay}
              >
                {busy ? "Restarting…" : "Replay"}
              </button>
            ) : (
              <button
                type="button"
                className="walkthrough-coach__btn walkthrough-coach__btn--primary"
                disabled={busy}
                onClick={onNext}
              >
                {busy ? "…" : "Next"}
              </button>
            )}
          </div>
        </div>
        <p className="walkthrough-coach__hint">
          Drag the bar to move · Arrow keys work too ·{" "}
          <Link
            href="/"
            className="underline underline-offset-2"
            data-walkthrough-allow
            onClick={(e) => {
              e.preventDefault();
              startEnd(() => {
                onEnd();
              });
            }}
          >
            HostelHub
          </Link>
        </p>
      </div>
    </div>
  );

  return (
    <>
      <WalkthroughSpotlight target={spotlight} />
      {mounted ? createPortal(coach, document.body) : null}
    </>
  );
}
