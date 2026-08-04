"use client";

import { useCallback, useEffect, useState } from "react";
import {
  GUEST_CHAPTER_LABEL,
  GUEST_CHAPTERS,
  getHouseRewardState,
  prizeById,
  resetHouseRewards,
  spinHouseWheel,
  type GuestChapter,
  type HouseRewardState,
} from "@/data/demo/badge-store";
import { useGuestAppearance } from "@/components/guest/GuestAppearanceProvider";
import type { WheelIconId, WheelSlice } from "@/lib/wheel-config";
import Link from "next/link";

function useHouseRewards(stayId: string) {
  // Always start empty so SSR and the client's first paint match.
  const [state, setState] = useState<HouseRewardState>(() => ({
    stayId,
    visitedChapters: [],
    openedInfoCards: [],
    requiredInfoCardIds: [],
    infoRequirementsSynced: false,
    wheelUnlocked: false,
    spun: false,
    prizeId: null,
  }));

  useEffect(() => {
    setState(getHouseRewardState(stayId));
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<HouseRewardState>).detail;
      if (detail?.stayId === stayId) setState(detail);
    };
    const onStorage = () => setState(getHouseRewardState(stayId));
    window.addEventListener("hh-house-rewards", onUpdate);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("hh-house-rewards", onUpdate);
      window.removeEventListener("storage", onStorage);
    };
  }, [stayId]);

  return state;
}

function PrizeIcon({
  icon,
  className,
}: {
  icon: WheelIconId;
  className?: string;
}) {
  const common = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };
  switch (icon) {
    case "cup":
      return (
        <svg {...common}>
          <path d="M8 21h8" />
          <path d="M12 17v4" />
          <path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" />
          <path d="M17 6h1.5a2.5 2.5 0 0 1 0 5H17" />
        </svg>
      );
    case "clock":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 8v4l2.5 1.5" />
        </svg>
      );
    case "sticker":
      return (
        <svg {...common}>
          <path d="M12 3 14.5 9.5 21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3Z" />
        </svg>
      );
    case "pot":
      return (
        <svg {...common}>
          <path d="M6 10h12v2a6 6 0 0 1-12 0v-2Z" />
          <path d="M9 10V8a3 3 0 0 1 6 0v2" />
          <path d="M4 12h2M18 12h2" />
        </svg>
      );
    case "glass":
      return (
        <svg {...common}>
          <path d="M8 4h8l-1 10a3 3 0 0 1-6 0L8 4Z" />
          <path d="M10 21h4" />
          <path d="M12 14v7" />
        </svg>
      );
    case "shirt":
      return (
        <svg {...common}>
          <path d="M9 4 12 6l3-2 4 2-2 3v11H7V9L5 6l4-2Z" />
        </svg>
      );
    case "key":
      return (
        <svg {...common}>
          <circle cx="8" cy="10" r="3.5" />
          <path d="M11 10h9v3h-2v2h-2v-2h-2" />
        </svg>
      );
    case "ticket":
      return (
        <svg {...common}>
          <path d="M4 9a2 2 0 0 0 0 4v3h16v-3a2 2 0 0 0 0-4V6H4v3Z" />
          <path d="M12 6v12" strokeDasharray="2 2" />
        </svg>
      );
    case "gift":
      return (
        <svg {...common}>
          <rect x="5" y="11" width="14" height="9" rx="1" />
          <path d="M5 11h14V8H5v3Z" />
          <path d="M12 8v12" />
          <path d="M12 8c-2-3-5-2-5 0s3 2 5 0Z" />
          <path d="M12 8c2-3 5-2 5 0s-3 2-5 0Z" />
        </svg>
      );
    case "bed":
      return (
        <svg {...common}>
          <path d="M4 18V9h3a3 3 0 0 1 3 3v1h10v5" />
          <path d="M4 14h16" />
          <path d="M4 18h16" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="7" />
        </svg>
      );
  }
}

/** SVG pie: each wedge + its icon share the same mid-angle so icons sit in slice centres. */
function HouseWheelDisc({
  rotation,
  slices,
  ariaLabel,
}: {
  rotation: number;
  slices: WheelSlice[];
  ariaLabel: string;
}) {
  const n = Math.max(slices.length, 1);
  const slice = 360 / n;
  const r = 100;
  const cx = 100;
  const cy = 100;

  function polar(angleDeg: number, radius: number) {
    const a = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a) };
  }

  function wedgePath(i: number) {
    const start = i * slice;
    const end = (i + 1) * slice;
    const p0 = polar(start, r);
    const p1 = polar(end, r);
    const large = slice > 180 ? 1 : 0;
    return `M ${cx} ${cy} L ${p0.x} ${p0.y} A ${r} ${r} 0 ${large} 1 ${p1.x} ${p1.y} Z`;
  }

  return (
    <div
      className="house-wheel-wrap"
      role="img"
      aria-label={ariaLabel}
    >
      <div
        className="house-wheel"
        style={{ ["--wheel-rot" as string]: `${rotation}deg` }}
      >
        <div className="house-wheel__spin">
          <svg
            className="house-wheel__svg"
            viewBox="0 0 200 200"
            aria-hidden
          >
            {slices.map((prize, i) => {
              const mid = i * slice + slice / 2;
              const iconPos = polar(mid, r * 0.58);
              return (
                <g key={prize.id}>
                  <path d={wedgePath(i)} fill={prize.color} />
                  <foreignObject
                    x={iconPos.x - 11}
                    y={iconPos.y - 11}
                    width={22}
                    height={22}
                  >
                    <div className="house-wheel__fo-inner">
                      <PrizeIcon icon={prize.icon} />
                    </div>
                  </foreignObject>
                </g>
              );
            })}
            <circle
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke="rgba(255,255,255,0.55)"
              strokeWidth="2.5"
            />
            <circle cx={cx} cy={cy} r={14} fill="#1a1f1c" />
            <circle
              cx={cx}
              cy={cy}
              r={14}
              fill="none"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="1.5"
            />
          </svg>
        </div>
        <div className="house-wheel__pin" aria-hidden />
      </div>
    </div>
  );
}

function ExploreProgress({ state }: { state: HouseRewardState }) {
  const chaptersDone = state.visitedChapters.length;
  const chaptersTotal = GUEST_CHAPTERS.length;
  const infoRequired = state.requiredInfoCardIds.length;
  const infoDone = state.requiredInfoCardIds.filter((id) =>
    state.openedInfoCards.includes(id),
  ).length;

  return (
    <>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Chapters visited">
        {GUEST_CHAPTERS.map((chapter) => {
          const got = state.visitedChapters.includes(chapter);
          return (
            <li key={chapter}>
              <span
                className={`house-badge house-badge--passport house-badge--ink${got ? " house-badge--earned" : ""}`}
              >
                {GUEST_CHAPTER_LABEL[chapter]}
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-2 type-caption text-text-secondary">
        Chapters {chaptersDone}/{chaptersTotal}
        {infoRequired > 0
          ? ` · Info cards ${infoDone}/${infoRequired}`
          : " · Open Info to load guide cards"}
      </p>
    </>
  );
}

/** Light progress strip on House — links to You for the wheel. */
export function HouseRewardRail({
  stayId,
  hostelId,
}: {
  stayId: string;
  hostelId: string;
}) {
  const appearance = useGuestAppearance(hostelId);
  const state = useHouseRewards(stayId);

  if (!appearance.bubblesEnabled) return null;

  return (
    <section
      className="mt-5 animate-fade-rise border-l-2 border-accent-primary pl-4"
      aria-label="Stay explore"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="type-label text-text-muted">Explore unlock</p>
          <p className="mt-1 type-body-sm font-medium text-text-primary">
            {state.wheelUnlocked
              ? "Wheel unlocked — spin on You"
              : "Visit every tab + open all Info cards"}
          </p>
        </div>
        <Link
          href="/guest/you"
          className="shrink-0 type-caption font-medium text-accent-primary"
        >
          {appearance.wheelEnabled && state.wheelUnlocked
            ? "Spin on You →"
            : "Progress →"}
        </Link>
      </div>
      <ExploreProgress state={state} />
    </section>
  );
}

export function YouRewardsPanel({
  stayId,
  hostelId,
  slices,
}: {
  stayId: string;
  hostelId: string;
  slices: WheelSlice[];
}) {
  const appearance = useGuestAppearance(hostelId);
  const state = useHouseRewards(stayId);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [result, setResult] = useState<WheelSlice | null>(null);

  const missing = GUEST_CHAPTERS.filter(
    (c) => !state.visitedChapters.includes(c),
  );
  const prize = result ?? prizeById(state.prizeId, slices);
  const unlocked = state.wheelUnlocked;
  const n = Math.max(slices.length, 1);

  const onSpin = useCallback(() => {
    if (spinning || state.spun || !unlocked) return;
    setSpinning(true);
    setResult(null);
    const next = spinHouseWheel(stayId, slices);
    const won = prizeById(next.prizeId, slices);
    const idx = Math.max(
      0,
      slices.findIndex((p) => p.id === next.prizeId),
    );
    const slice = 360 / n;
    const target = 360 * 5 + (360 - idx * slice - slice / 2);
    setRotation(target);
    window.setTimeout(() => {
      setResult(won);
      setSpinning(false);
    }, 2600);
  }, [spinning, state.spun, unlocked, stayId, slices, n]);

  if (!appearance.wheelEnabled) return null;

  return (
    <div className="space-y-6 animate-fade-rise animate-delay-1">
      <section aria-labelledby="you-explore">
        <h2 id="you-explore" className="type-section">
          Explore unlock
        </h2>
        <p className="mt-1 type-body-sm text-text-secondary">
          Visit every tab and open all Info cards to unlock the house wheel.
        </p>
        <ExploreProgress state={state} />
      </section>

      <section
        className="rounded-[var(--radius-lg)] border border-border bg-surface-elevated/90 px-4 py-5"
        aria-labelledby="house-rewards-title"
      >
        <p className="type-label text-text-muted">House rewards</p>
        <h2 id="house-rewards-title" className="mt-1 type-card">
          Spin the wheel
        </h2>
        <p className="mt-1 type-caption text-text-secondary max-w-sm">
          Explore every chapter, open all the Info cards, then claim a house
          treat.
        </p>

        <div className="mt-6 flex flex-col items-center gap-5">
          <HouseWheelDisc
            rotation={rotation}
            slices={slices}
            ariaLabel={
              prize
                ? `Won ${prize.label}`
                : unlocked
                  ? "Prize wheel ready to spin"
                  : "Prize wheel locked"
            }
          />

          {!unlocked ? (
            <div className="w-full space-y-3 text-center">
              <p className="type-body-sm text-text-secondary">
                {missing.length === 0
                  ? "Almost there — open every Info card, then come back."
                  : `Still to explore: ${missing
                      .map((c) => GUEST_CHAPTER_LABEL[c])
                      .join(" · ")}.`}
              </p>
              {missing[0] ? (
                <Link
                  href={chapterHref(missing[0])}
                  className="inline-flex bg-accent-primary px-5 py-2.5 type-body-sm font-semibold text-text-on-accent"
                  style={{ borderRadius: "var(--radius-control)" }}
                >
                  Continue exploring
                </Link>
              ) : (
                <Link
                  href="/guest/info"
                  className="inline-flex bg-accent-primary px-5 py-2.5 type-body-sm font-semibold text-text-on-accent"
                  style={{ borderRadius: "var(--radius-control)" }}
                >
                  Open Info cards
                </Link>
              )}
            </div>
          ) : !state.spun || spinning ? (
            <button
              type="button"
              disabled={spinning}
              onClick={onSpin}
              className="bg-accent-primary px-6 py-3 type-body-sm font-semibold text-text-on-accent disabled:cursor-not-allowed disabled:opacity-45"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              {spinning ? "Spinning…" : "Spin once"}
            </button>
          ) : (
            <div className="w-full text-center" role="status">
              <p className="type-label text-text-muted">Your prize</p>
              <p className="mt-1 type-section text-accent-primary">
                {prize?.label ?? "House treat"}
              </p>
              <p className="mt-1 type-body-sm text-text-secondary">
                {prize?.detail ?? "Show this screen at reception."}
              </p>
            </div>
          )}
        </div>
      </section>

      <button
        type="button"
        className="type-caption font-medium text-text-muted underline-offset-2 hover:text-text-secondary hover:underline"
        onClick={() => {
          if (
            !window.confirm(
              "Reset explore progress and the wheel for this stay?",
            )
          ) {
            return;
          }
          resetHouseRewards(stayId);
          setResult(null);
          setSpinning(false);
          setRotation(0);
        }}
      >
        Reset explore &amp; wheel
      </button>
    </div>
  );
}

function chapterHref(chapter: GuestChapter): string {
  switch (chapter) {
    case "house":
      return "/guest";
    case "people":
      return "/guest/meet";
    case "info":
      return "/guest/info";
    case "out":
      return "/guest/out";
    case "events":
      return "/guest/events";
    case "you":
      return "/guest/you";
  }
}
