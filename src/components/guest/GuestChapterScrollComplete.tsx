"use client";

import { useEffect, useRef } from "react";
import {
  recordChapterVisit,
  type GuestChapter,
} from "@/data/demo/badge-store";

function resolveScrollRoot(node: HTMLElement, rootSelector?: string): Element | null {
  if (rootSelector) {
    const el = document.querySelector(rootSelector);
    if (el) return el;
  }
  let parent: HTMLElement | null = node.parentElement;
  while (parent) {
    const style = window.getComputedStyle(parent);
    const oy = style.overflowY;
    if (
      (oy === "auto" || oy === "scroll" || oy === "overlay") &&
      parent.scrollHeight > parent.clientHeight + 8
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

/**
 * Marks a guest chapter complete when this sentinel reaches the viewport
 * (guest scrolled to the bottom of the section). Short pages that fit on
 * screen complete once the bottom is already visible.
 */
export function GuestChapterScrollComplete({
  stayId,
  chapter,
  /** Preferred scroll container selector (e.g. calendar pane / list panel). */
  rootSelector,
}: {
  stayId: string;
  chapter: GuestChapter;
  rootSelector?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const done = useRef(false);

  useEffect(() => {
    done.current = false;
    const node = ref.current;
    if (!node || !stayId) return;

    const mark = () => {
      if (done.current) return;
      done.current = true;
      recordChapterVisit(stayId, chapter);
    };

    const scrollRoot = resolveScrollRoot(node, rootSelector);
    const viewHeight = scrollRoot
      ? (scrollRoot as HTMLElement).clientHeight
      : window.innerHeight;
    const scrollHeight = scrollRoot
      ? (scrollRoot as HTMLElement).scrollHeight
      : document.documentElement.scrollHeight;

    // Section already fully on screen — bottom is reached without scrolling.
    if (scrollHeight <= viewHeight + 48) {
      const rect = node.getBoundingClientRect();
      if (rect.top < viewHeight + 64 && rect.bottom > 0) {
        mark();
        return;
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting && e.intersectionRatio >= 0)) {
          mark();
        }
      },
      {
        root: scrollRoot,
        rootMargin: "0px 0px 80px 0px",
        threshold: 0,
      },
    );
    observer.observe(node);

    // Catch already-visible sentinel (layout after paint).
    requestAnimationFrame(() => {
      const rect = node.getBoundingClientRect();
      const bottom = scrollRoot
        ? (scrollRoot as HTMLElement).getBoundingClientRect().bottom
        : window.innerHeight;
      const top = scrollRoot
        ? (scrollRoot as HTMLElement).getBoundingClientRect().top
        : 0;
      if (rect.top >= top - 8 && rect.top <= bottom + 80) mark();
    });

    return () => observer.disconnect();
  }, [stayId, chapter, rootSelector]);

  return (
    <div
      ref={ref}
      className="guest-chapter-end"
      aria-hidden
      data-chapter={chapter}
    />
  );
}
