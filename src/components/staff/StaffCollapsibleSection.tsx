"use client";

import type { ReactNode } from "react";
import { StatusChip } from "@/components/ui/StatusChip";

export function StaffCollapsibleSection({
  id,
  title,
  chip,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  chip?: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const panelId = `house-section-panel-${id}`;
  const buttonId = `house-section-btn-${id}`;

  return (
    <section
      id={`house-section-${id}`}
      className={`staff-panel staff-house-section${open ? " staff-house-section--open" : ""}`}
      aria-labelledby={buttonId}
    >
      <h2 className="staff-house-section__heading">
        <button
          type="button"
          id={buttonId}
          className="staff-house-section__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <span className="staff-house-section__toggle-main">
            <span className="staff-house-section__title">{title}</span>
            {chip}
          </span>
          <span className="staff-house-section__chevron" aria-hidden>
            {open ? "▾" : "▸"}
          </span>
        </button>
      </h2>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="staff-house-section__body"
      >
        {open ? children : null}
      </div>
    </section>
  );
}

export function StaffLogNewDisclosure({
  label = "Log new…",
  children,
}: {
  label?: string;
  children: ReactNode;
}) {
  return (
    <details className="staff-house__log-new">
      <summary className="staff-house__log-new-summary">
        <StatusChip tone="neutral">{label}</StatusChip>
      </summary>
      <div className="staff-house__log-new-body">{children}</div>
    </details>
  );
}
