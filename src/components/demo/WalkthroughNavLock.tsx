"use client";

import {
  useCallback,
  useEffect,
  useState,
  useTransition,
} from "react";
import { createPortal } from "react-dom";

function isAllowedNavTarget(el: EventTarget | null): boolean {
  if (!(el instanceof Element)) return false;
  return Boolean(
    el.closest(
      ".walkthrough-coach, .walkthrough-nav-lock, [data-walkthrough-allow]",
    ),
  );
}

function resolveAnchorUrl(anchor: HTMLAnchorElement): URL | null {
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return null;
  }
  if (href.toLowerCase().startsWith("javascript:")) return null;
  try {
    return new URL(href, window.location.href);
  } catch {
    return null;
  }
}

function isSameAppLocation(url: URL): boolean {
  return (
    url.origin === window.location.origin &&
    url.pathname === window.location.pathname &&
    url.search === window.location.search
  );
}

/** Blocks off-script navigation while the walkthrough is active. */
export function WalkthroughNavLock({
  active,
  onLeaveDemo,
}: {
  active: boolean;
  onLeaveDemo: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [, startLeave] = useTransition();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!active) setOpen(false);
  }, [active]);

  const block = useCallback((e: Event) => {
    e.preventDefault();
    e.stopPropagation();
    if (typeof e.stopImmediatePropagation === "function") {
      e.stopImmediatePropagation();
    }
    setOpen(true);
  }, []);

  useEffect(() => {
    if (!active) return;

    function onClick(e: MouseEvent) {
      if (e.defaultPrevented) return;
      if (e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (isAllowedNavTarget(e.target)) return;

      const anchor = (e.target as Element | null)?.closest?.("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;

      const url = resolveAnchorUrl(anchor);
      if (!url) return;
      if (isSameAppLocation(url)) return;

      block(e);
    }

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
    };
  }, [active, block]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!active || !mounted || !open) return null;

  return createPortal(
    <div
      className="walkthrough-nav-lock"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div
        className="walkthrough-nav-lock__card"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="walkthrough-nav-lock-title"
        aria-describedby="walkthrough-nav-lock-body"
      >
        <p className="walkthrough-nav-lock__eyebrow">Demo</p>
        <h2 id="walkthrough-nav-lock-title" className="walkthrough-nav-lock__title">
          Sorry, this function is currently disabled for the demo
        </h2>
        <p id="walkthrough-nav-lock-body" className="walkthrough-nav-lock__body">
          Stay on this step to keep the walkthrough on course — or leave to explore
          the full app on your own.
        </p>
        <div className="walkthrough-nav-lock__actions">
          <button
            type="button"
            className="walkthrough-coach__btn"
            onClick={() => setOpen(false)}
          >
            Stay in demo
          </button>
          <button
            type="button"
            className="walkthrough-coach__btn walkthrough-coach__btn--primary"
            data-walkthrough-allow
            onClick={() => {
              startLeave(() => {
                setOpen(false);
                onLeaveDemo();
              });
            }}
          >
            Check the full app
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
