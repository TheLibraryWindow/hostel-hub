"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { createPortal } from "react-dom";
import { WalkthroughSpotlight } from "@/components/demo/WalkthroughSpotlight";
import { WALKTHROUGH_COACH_OFFSET_KEY } from "@/lib/demo-walkthrough";

type Offset = { x: number; y: number };

function loadOffset(): Offset {
  if (typeof window === "undefined") return { x: 0, y: 0 };
  try {
    const raw = window.sessionStorage.getItem(WALKTHROUGH_COACH_OFFSET_KEY);
    if (!raw) return { x: 0, y: 0 };
    const parsed = JSON.parse(raw) as Partial<Offset>;
    const x = typeof parsed.x === "number" ? parsed.x : 0;
    const y = typeof parsed.y === "number" ? parsed.y : 0;
    return { x, y };
  } catch {
    return { x: 0, y: 0 };
  }
}

function saveOffset(offset: Offset) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(
    WALKTHROUGH_COACH_OFFSET_KEY,
    JSON.stringify(offset),
  );
}

/** CSS length that clears a visible bottom dock, else a small safe inset. */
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
  const gap = Math.max(12, window.innerHeight - top + 10);
  return `${gap}px`;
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
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [bottom, setBottom] = useState(
    "calc(0.85rem + env(safe-area-inset-bottom, 0px))",
  );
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
    setOffset(loadOffset());
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const sync = () => setBottom(dockClearance());
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [mounted, stepIndex]);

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
    saveOffset(offsetRef.current);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      /* already released */
    }
  }, []);

  const coach = (
    <div
      className={`walkthrough-coach${dragging ? " is-dragging" : ""}`}
      role="dialog"
      aria-label="App walkthrough"
      style={{
        bottom,
        transform: `translate(${offset.x}px, ${offset.y}px)`,
      }}
    >
      <div className="walkthrough-coach__card">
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
          Arrow keys work too ·{" "}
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
