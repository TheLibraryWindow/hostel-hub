"use client";

import { useEffect, useId, useRef, useState } from "react";
import { HouseInfoIcon } from "@/components/shared/HouseInfoIcon";
import {
  recordInfoCardOpen,
  syncInfoCardRequirements,
} from "@/data/demo/badge-store";
import type { HouseInfoCard } from "@/lib/types";

function excerpt(body: string, max = 110): string {
  const compact = body.replace(/\s+/g, " ").trim();
  if (compact.length <= max) return compact;
  return `${compact.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

function InfoCardRow({
  card,
  open,
  highlighted,
  onToggle,
}: {
  card: HouseInfoCard;
  open: boolean;
  highlighted: boolean;
  onToggle: () => void;
}) {
  const panelId = useId();
  const buttonId = useId();

  return (
    <article
      className={[
        "guest-info__card",
        open ? " guest-info__card--open" : "",
        highlighted ? " guest-info__card--target" : "",
      ].join("")}
      data-icon={card.iconId}
    >
      <button
        type="button"
        id={buttonId}
        className="guest-info__card-trigger"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="guest-info__card-icon" aria-hidden>
          <HouseInfoIcon iconId={card.iconId} />
        </span>
        <span className="guest-info__card-copy">
          <span className="guest-info__card-title">{card.title}</span>
          {!open ? (
            <span className="guest-info__card-excerpt">{excerpt(card.body)}</span>
          ) : null}
        </span>
        <span className="guest-info__card-chevron" aria-hidden>
          {open ? "−" : "+"}
        </span>
      </button>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        hidden={!open}
        className="guest-info__card-body"
      >
        <p>{card.body}</p>
      </div>
    </article>
  );
}

export function GuestInfoExperience({
  stayId,
  hostelName,
  cards,
  initialCardId,
}: {
  stayId: string;
  hostelName: string;
  cards: HouseInfoCard[];
  initialCardId?: string;
}) {
  const resolvedTarget =
    initialCardId && cards.some((c) => c.id === initialCardId)
      ? initialCardId
      : null;

  const [openId, setOpenId] = useState<string | null>(
    () => resolvedTarget ?? cards[0]?.id ?? null,
  );
  const [highlightId, setHighlightId] = useState<string | null>(resolvedTarget);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    syncInfoCardRequirements(
      stayId,
      cards.map((c) => c.id),
    );
  }, [stayId, cards]);

  useEffect(() => {
    if (openId) recordInfoCardOpen(stayId, openId);
  }, [stayId, openId]);

  useEffect(() => {
    if (!resolvedTarget || !listRef.current) return;
    const el = listRef.current.querySelector(
      `[data-card-id="${CSS.escape(resolvedTarget)}"]`,
    );
    if (el instanceof HTMLElement) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    setOpenId(resolvedTarget);
    setHighlightId(resolvedTarget);
    const timer = window.setTimeout(() => setHighlightId(null), 2400);
    return () => window.clearTimeout(timer);
  }, [resolvedTarget]);

  if (cards.length === 0) {
    return (
      <div className="guest-info animate-fade-rise" data-tour="guest-info">
        <header className="guest-info__header">
          <p className="type-label text-text-muted">Info</p>
          <h1 className="type-page mt-2">House guide</h1>
          <p className="mt-2 type-body text-text-secondary max-w-prose">
            Facility notes and communal rules for {hostelName} will appear here
            when reception publishes them.
          </p>
        </header>
        <div className="guest-info__empty mt-8" role="status">
          <p className="type-body-sm text-text-secondary">
            No guide cards yet — ask the desk, or check back after staff add
            kitchen, lounge, and house rules.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="guest-info animate-fade-rise" data-tour="guest-info">
      <header className="guest-info__header">
        <p className="type-label text-text-muted">Info</p>
        <h1 className="type-page mt-2">House guide</h1>
        <p className="mt-2 type-body text-text-secondary max-w-prose">
          How shared spaces work at {hostelName} — kitchen, courtyard, quiet
          hours, and the rest of the house. Open each card, then scroll to the
          bottom to tick off Info.
        </p>
        {initialCardId && !resolvedTarget ? (
          <p className="mt-3 type-caption text-text-muted" role="status">
            That guide card isn’t published — browse the list below.
          </p>
        ) : null}
      </header>

      <div className="guest-info__index mt-6" aria-hidden>
        {cards.map((card) => (
          <span
            key={card.id}
            className="guest-info__index-dot"
            data-icon={card.iconId}
          />
        ))}
      </div>

      <div className="guest-info__list mt-4" ref={listRef}>
        {cards.map((card, i) => (
          <div
            key={card.id}
            data-card-id={card.id}
            className="animate-fade-rise"
            style={{ animationDelay: `${Math.min(i, 6) * 45}ms` }}
          >
            <InfoCardRow
              card={card}
              open={openId === card.id}
              highlighted={highlightId === card.id}
              onToggle={() =>
                setOpenId((prev) => (prev === card.id ? null : card.id))
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
