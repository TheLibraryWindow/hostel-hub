"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const VIEW_KEY = "hh_demo_viewport";
const ROLE_KEY = "hh_demo_role";
const NARROW_MQ = "(max-width: 480px)";

export type DemoViewport = "desktop" | "phone";
export type DemoRole = "guest" | "staff";

function readView(): DemoViewport {
  if (typeof window === "undefined") return "desktop";
  const v = window.localStorage.getItem(VIEW_KEY);
  return v === "phone" ? "phone" : "desktop";
}

function applyViewportClass(view: DemoViewport, nativeNarrow: boolean) {
  const root = document.documentElement;
  root.classList.remove("demo-view-phone", "demo-view-desktop");
  // Native narrow phones: don't add an extra phone frame
  if (nativeNarrow) {
    root.classList.add("demo-view-desktop");
    return;
  }
  root.classList.add(view === "phone" ? "demo-view-phone" : "demo-view-desktop");
}

/** Compact demo-only controls: viewport + Guest/Staff shortcuts. */
export function DemoToolbar({
  activeRole,
}: {
  /** Highlight based on current app area */
  activeRole?: DemoRole;
}) {
  const router = useRouter();
  const pathname = usePathname();
  // SSR + first client paint share this default — localStorage applied after mount.
  const [view, setView] = useState<DemoViewport>("desktop");
  // null until hydrated so we don't flash the viewport toggle on real phones.
  const [nativeNarrow, setNativeNarrow] = useState<boolean | null>(null);

  const inferredRole: DemoRole =
    activeRole ??
    (pathname.startsWith("/staff") ? "staff" : "guest");

  const showViewportToggle = nativeNarrow === false;

  useEffect(() => {
    const mq = window.matchMedia(NARROW_MQ);
    const sync = () => {
      const narrow = mq.matches;
      setNativeNarrow(narrow);
      const nextView = readView();
      setView(nextView);
      applyViewportClass(nextView, narrow);
    };
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  function setViewport(next: DemoViewport) {
    setView(next);
    window.localStorage.setItem(VIEW_KEY, next);
    applyViewportClass(next, nativeNarrow === true);
  }

  function goGuest() {
    window.localStorage.setItem(ROLE_KEY, "guest");
    router.push("/guest/access");
  }

  function goStaff() {
    window.localStorage.setItem(ROLE_KEY, "staff");
    router.push("/staff/access");
  }

  return (
    <div className="demo-toolbar" role="region" aria-label="Demo controls">
      <p className="demo-toolbar__eyebrow">Demo controls</p>
      <div className="demo-toolbar__groups">
        {showViewportToggle ? (
          <div
            className="demo-toolbar__group demo-toolbar__group--viewport"
            role="group"
            aria-label="Viewport preview"
          >
            <button
              type="button"
              className={`demo-toolbar__btn${view === "desktop" ? " demo-toolbar__btn--active" : ""}`}
              aria-pressed={view === "desktop"}
              title="Desktop stage + rail layout"
              onClick={() => setViewport("desktop")}
            >
              Desktop
            </button>
            <button
              type="button"
              className={`demo-toolbar__btn${view === "phone" ? " demo-toolbar__btn--active" : ""}`}
              aria-pressed={view === "phone"}
              title="Phone-width preview (~390px)"
              onClick={() => setViewport("phone")}
            >
              Phone
            </button>
          </div>
        ) : null}

        <div
          className="demo-toolbar__group"
          role="group"
          aria-label="Demo role"
        >
          <button
            type="button"
            className={`demo-toolbar__btn${inferredRole === "guest" ? " demo-toolbar__btn--active" : ""}`}
            aria-pressed={inferredRole === "guest"}
            onClick={goGuest}
          >
            Guest
          </button>
          <button
            type="button"
            className={`demo-toolbar__btn${inferredRole === "staff" ? " demo-toolbar__btn--active" : ""}`}
            aria-pressed={inferredRole === "staff"}
            onClick={goStaff}
          >
            Staff
          </button>
        </div>
      </div>
      <p className="demo-toolbar__note">
        Preview only
        {showViewportToggle
          ? " · Desktop = stage + rail · Phone = focused frame"
          : ""}
        {" · "}
        <Link href="/demo" className="underline underline-offset-2">
          Walkthrough
        </Link>
        {" · "}
        <Link href="/" className="underline underline-offset-2">
          Landing
        </Link>
      </p>
    </div>
  );
}
