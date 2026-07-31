"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

/**
 * Compact “i” control — keeps section titles scannable and moves
 * explanatory copy into an on-demand tip.
 */
export function StaffInfoTip({
  label,
  children,
}: {
  /** Accessible name, e.g. “About Arrivals waiting”. */
  label: string;
  children: ReactNode;
}) {
  const tipId = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        buttonRef.current?.focus();
      }
    }

    function onPointerDown(event: MouseEvent | PointerEvent) {
      const target = event.target as Node | null;
      if (target && rootRef.current && !rootRef.current.contains(target)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  return (
    <span className="staff-info-tip" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className={`staff-info-tip__btn${open ? " staff-info-tip__btn--open" : ""}`}
        aria-label={label}
        aria-expanded={open}
        aria-controls={tipId}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden>i</span>
      </button>
      {open ? (
        <span
          id={tipId}
          role="note"
          className="staff-info-tip__panel"
        >
          {children}
        </span>
      ) : null}
    </span>
  );
}

/** Title row with optional chip/status slot and an info tip. */
export function StaffHeadingWithInfo({
  id,
  title,
  info,
  as: Tag = "h2",
  titleClassName = "staff-title",
  after,
}: {
  id?: string;
  title: string;
  info: ReactNode;
  as?: "h1" | "h2" | "h3" | "p";
  titleClassName?: string;
  after?: ReactNode;
}) {
  return (
    <div className="staff-heading-with-info">
      <Tag id={id} className={titleClassName}>
        {title}
      </Tag>
      <StaffInfoTip label={`About ${title}`}>{info}</StaffInfoTip>
      {after}
    </div>
  );
}
