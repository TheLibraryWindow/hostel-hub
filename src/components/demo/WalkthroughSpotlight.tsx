"use client";

import { useEffect, useState } from "react";

type Box = { top: number; left: number; width: number; height: number };

/**
 * Dims the page and cuts a hole around `[data-tour="…"]`.
 * Falls back to a full veil when the target is missing.
 */
export function WalkthroughSpotlight({
  target,
}: {
  target?: string | null;
}) {
  const [box, setBox] = useState<Box | null>(null);

  useEffect(() => {
    if (!target) {
      setBox(null);
      return;
    }

    let cancelled = false;
    let tries = 0;

    const measure = () => {
      if (cancelled) return;
      const el = document.querySelector(
        `[data-tour="${CSS.escape(target)}"]`,
      ) as HTMLElement | null;
      if (!el) {
        setBox(null);
        if (tries < 12) {
          tries += 1;
          window.setTimeout(measure, 80);
        }
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) {
        if (tries < 12) {
          tries += 1;
          window.setTimeout(measure, 80);
        }
        return;
      }
      const pad = 10;
      setBox({
        top: Math.max(8, r.top - pad),
        left: Math.max(8, r.left - pad),
        width: Math.min(window.innerWidth - 16, r.width + pad * 2),
        height: r.height + pad * 2,
      });
      el.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
    };

    measure();
    const onResize = () => measure();
    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    const late = window.setTimeout(measure, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(late);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
    };
  }, [target]);

  if (!target || !box) {
    return <div className="walkthrough-veil" aria-hidden />;
  }

  return (
    <div
      className="walkthrough-spotlight"
      aria-hidden
      style={{
        top: box.top,
        left: box.left,
        width: box.width,
        height: box.height,
      }}
    />
  );
}
