"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

type Box = { top: number; left: number; width: number; height: number };

const PAD = 12;
/** Keep the ring clear of the guest/staff bottom dock. */
const DOCK_GAP = 12;
/** Extra clip so soft ring glow never paints over dock icons. */
const DOCK_CLIP_PAD = 4;
/** Reject near-zero rects that produce the “thin left slit” bug. */
const MIN_WIDTH = 120;
const MIN_HEIGHT = 32;
const RADIUS = 14;

/** Top edge of a visible bottom dock, or null when none is showing. */
function visibleDockTop(): number | null {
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
  return top;
}

/** Bottom edge of sticky top chrome (staff header / toolbar), or 0. */
function visibleChromeBottom(): number {
  const headers = document.querySelectorAll<HTMLElement>(
    ".staff-ops__top, .demo-toolbar",
  );
  let bottom = 0;
  for (const header of headers) {
    const style = window.getComputedStyle(header);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const r = header.getBoundingClientRect();
    if (r.height < 8 || r.width < 8) continue;
    // Only treat as chrome when stuck near the top of the viewport.
    if (r.top > 8) continue;
    bottom = Math.max(bottom, r.bottom);
  }
  return bottom;
}

/**
 * Clip the portaled overlay so its glow cannot cover the bottom dock
 * or sticky top header chrome.
 */
function chromeClipPath(): string | undefined {
  const topInset = Math.max(0, visibleChromeBottom());
  const dockTop = visibleDockTop();
  const bottomInset =
    dockTop === null
      ? 0
      : Math.max(0, window.innerHeight - dockTop + DOCK_CLIP_PAD);
  if (topInset < 1 && bottomInset < 1) return undefined;
  return `inset(${topInset}px 0px ${bottomInset}px 0px)`;
}

/**
 * Highlights `[data-tour="…"]` with a green ring only (no page dim).
 *
 * Renders via portal to `document.body`. Measurement uses viewport
 * coordinates, which only match `position: fixed` when the overlay is
 * outside `.demo-app-shell` (`container-type: inline-size` makes the shell
 * a fixed containing block).
 */
export function WalkthroughSpotlight({
  target,
}: {
  target?: string | null;
}) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [clipPath, setClipPath] = useState<string | undefined>(undefined);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const boxRef = useRef<Box | null>(null);
  const animateGeometryRef = useRef(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const syncDockClip = () => {
    const next = chromeClipPath() ?? "";
    if (rootRef.current) {
      rootRef.current.style.clipPath = next;
    }
    setClipPath((prev) => {
      const normalized = next || undefined;
      return prev === normalized ? prev : normalized;
    });
  };

  const paintRing = (next: Box | null, animate: boolean) => {
    const el = ringRef.current;
    boxRef.current = next;
    if (!el) {
      setVisible(Boolean(next));
      return;
    }

    if (!next) {
      el.style.opacity = "0";
      setVisible(false);
      return;
    }

    el.style.transition = animate
      ? "top 0.22s ease, left 0.22s ease, width 0.22s ease, height 0.22s ease, opacity 0.18s ease"
      : "opacity 0.18s ease";
    el.style.top = `${next.top}px`;
    el.style.left = `${next.left}px`;
    el.style.width = `${next.width}px`;
    el.style.height = `${next.height}px`;
    el.style.opacity = "1";
    setVisible(true);
  };

  // Apply any pending box once the ring node mounts (deps only — not every paint).
  useEffect(() => {
    if (!mounted || !target) return;
    if (boxRef.current) {
      paintRing(boxRef.current, animateGeometryRef.current);
      animateGeometryRef.current = false;
    }
  }, [mounted, target]);

  useEffect(() => {
    if (!target) {
      boxRef.current = null;
      setVisible(false);
      return;
    }

    let cancelled = false;
    let tries = 0;
    let didScroll = false;
    let delayTimers: number[] = [];
    let ro: ResizeObserver | null = null;
    let observed: Element | null = null;
    let rafId = 0;
    let scrolling = false;
    let scrollIdleTimer = 0;

    const clearDelays = () => {
      for (const id of delayTimers) window.clearTimeout(id);
      delayTimers = [];
    };

    const applyRing = (next: Box | null) => {
      if (cancelled) return;
      const animate = animateGeometryRef.current;
      paintRing(next, animate);
      syncDockClip();
      animateGeometryRef.current = false;
    };

    const readBox = (el: HTMLElement): Box | null => {
      const r = el.getBoundingClientRect();
      if (r.width < MIN_WIDTH || r.height < MIN_HEIGHT) return null;

      const dockTop = visibleDockTop();
      const chromeBottom = visibleChromeBottom();
      const maxBottom =
        dockTop !== null
          ? Math.max(0, dockTop - DOCK_GAP)
          : window.innerHeight;

      const top = Math.max(chromeBottom, r.top - PAD);
      const left = Math.max(0, r.left - PAD);
      const right = Math.min(window.innerWidth, r.right + PAD);
      const bottom = Math.min(maxBottom, r.bottom + PAD);
      const width = right - left;
      const height = bottom - top;

      if (width < MIN_WIDTH || height < MIN_HEIGHT) return null;
      return { top, left, width, height };
    };

    const measure = () => {
      if (cancelled) return;
      const el = document.querySelector(
        `[data-tour="${CSS.escape(target)}"]`,
      ) as HTMLElement | null;

      if (!el) {
        applyRing(null);
        if (tries < 20) {
          tries += 1;
          delayTimers.push(window.setTimeout(measure, 80));
        }
        return;
      }

      if (observed !== el) {
        ro?.disconnect();
        ro = new ResizeObserver(() => {
          if (scrolling) return;
          measure();
        });
        ro.observe(el);
        const shell = el.closest(".demo-app-shell");
        if (shell) ro.observe(shell);
        observed = el;
      }

      const next = readBox(el);
      if (!next) {
        applyRing(null);
        if (tries < 20) {
          tries += 1;
          delayTimers.push(window.setTimeout(measure, 80));
        }
        return;
      }

      tries = 0;
      applyRing(next);

      if (!didScroll) {
        didScroll = true;
        el.scrollIntoView({
          block: "center",
          inline: "nearest",
          behavior: "auto",
        });
        delayTimers.push(window.setTimeout(measure, 50));
      }
    };

    const onScroll = () => {
      scrolling = true;
      window.clearTimeout(scrollIdleTimer);
      scrollIdleTimer = window.setTimeout(() => {
        scrolling = false;
      }, 80);

      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = document.querySelector(
          `[data-tour="${CSS.escape(target)}"]`,
        ) as HTMLElement | null;
        if (!el) return;
        const next = readBox(el);
        if (next) applyRing(next);
      });
    };

    const onResize = () => measure();

    // Animate geometry only when the spotlight target changes.
    animateGeometryRef.current = true;

    const start = window.requestAnimationFrame(() => {
      measure();
      delayTimers.push(window.setTimeout(measure, 100));
      delayTimers.push(window.setTimeout(measure, 300));
    });

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onScroll, true);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(start);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.clearTimeout(scrollIdleTimer);
      clearDelays();
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [target]);

  if (!mounted || !target) return null;

  return createPortal(
    <div
      ref={rootRef}
      className="walkthrough-spotlight"
      aria-hidden
      style={clipPath ? { clipPath } : undefined}
    >
      <div
        ref={ringRef}
        className={`walkthrough-spotlight__ring${visible ? " is-visible" : ""}`}
        style={{
          top: 0,
          left: 0,
          width: 0,
          height: 0,
          borderRadius: RADIUS,
          opacity: 0,
        }}
      />
    </div>,
    document.body,
  );
}
