"use client";

import { useCallback, useEffect, useState } from "react";
import {
  getHouseRewardState,
  HOUSE_BADGES,
  prizeById,
  spinHouseWheel,
  WHEEL_PRIZES,
  type HouseRewardState,
  type WheelPrize,
} from "@/data/demo/badge-store";
import { useGuestAppearance } from "@/components/guest/GuestAppearanceProvider";
import Link from "next/link";

function useHouseRewards(stayId: string) {
  const [state, setState] = useState<HouseRewardState>(() =>
    getHouseRewardState(stayId),
  );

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

function PrizeIcon({ icon }: { icon: WheelPrize["icon"] }) {
  const common = {
    width: 22,
    height: 22,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  switch (icon) {
    case "cup":
      return (
        <svg {...common}>
          <path d="M4 8h12v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Z" />
          <path d="M16 9h2.5a2.5 2.5 0 0 1 0 5H16" />
          <path d="M8 4c.5 1 .5 2 0 3M12 4c.5 1 .5 2 0 3" />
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
          <path d="M12 3 14.5 9.5 21 10.2 16 14.8 17.5 21 12 17.8 6.5 21 8 14.8 3 10.2 9.5 9.5 12 3Z" />
        </svg>
      );
    case "pot":
      return (
        <svg {...common}>
          <path d="M5 11h14v5a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4v-5Z" />
          <path d="M3 11h18M9 7c0-1.5 1.3-3 3-3s3 1.5 3 3" />
        </svg>
      );
    case "glass":
      return (
        <svg {...common}>
          <path d="M8 4h8l-1.2 10.5a3 3 0 0 1-3 2.7 3 3 0 0 1-3-2.7L8 4Z" />
          <path d="M12 17.2V21M9 21h6" />
        </svg>
      );
    case "shirt":
      return (
        <svg {...common}>
          <path d="M9 4 12 6.5 15 4l4 2.5v3.5l-3-.8V20H8V8.7l-3 .8V6.5L9 4Z" />
        </svg>
      );
  }
}

/** Light progress strip on House — links to You for the passport + wheel. */
export function HouseRewardRail({
  stayId,
  hostelId,
}: {
  stayId: string;
  hostelId: string;
}) {
  const appearance = useGuestAppearance(hostelId);
  const state = useHouseRewards(stayId);
  const earned = state.earned.length;
  const total = HOUSE_BADGES.length;
  const complete = earned >= total;

  // bubblesEnabled → passport / rewards visible
  if (!appearance.bubblesEnabled) return null;

  return (
    <section
      className="mt-5 animate-fade-rise border-l-2 border-accent-primary pl-4"
      aria-label="Stay passport"
    >
      <div className="flex items-baseline justify-between gap-3">
        <div>
          <p className="type-label text-text-muted">Stay passport</p>
          <p className="mt-1 type-body-sm font-medium text-text-primary">
            {complete
              ? "All stamps collected"
              : `Browse the guide to stamp · ${earned}/${total}`}
          </p>
        </div>
        <Link
          href="/guest/you"
          className="shrink-0 type-caption font-medium text-accent-primary"
        >
          {appearance.wheelEnabled && complete
            ? "Spin on You →"
            : "Passport →"}
        </Link>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Stamp progress">
        {HOUSE_BADGES.map((badge) => {
          const got = state.earned.includes(badge.id);
          return (
            <li key={badge.id}>
              <span
                className={`house-badge house-badge--${badge.tone}${got ? " house-badge--earned" : ""}`}
                title={badge.title}
              >
                {badge.title}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Primary wheel + badges — lives on You. */
export function YouRewardsPanel({
  stayId,
  hostelId,
}: {
  stayId: string;
  hostelId: string;
}) {
  const appearance = useGuestAppearance(hostelId);
  const state = useHouseRewards(stayId);
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const prize = prizeById(state.prizeId);
  const unlocked = state.wheelUnlocked;
  const done = state.spun && prize;
  const n = WHEEL_PRIZES.length;
  const showRewards = appearance.bubblesEnabled;
  const showWheel = appearance.wheelEnabled && showRewards;

  const onSpin = useCallback(() => {
    if (!showWheel || !unlocked || state.spun || spinning) return;
    setSpinning(true);
    const next = spinHouseWheel(stayId);
    const idx = Math.max(
      0,
      WHEEL_PRIZES.findIndex((p) => p.id === next.prizeId),
    );
    const slice = 360 / n;
    const target = 360 * 5 + (360 - idx * slice - slice / 2);
    setRotation(target);
    window.setTimeout(() => setSpinning(false), 3000);
  }, [stayId, unlocked, state.spun, spinning, n, showWheel]);

  if (!showRewards) return null;

  return (
    <div className="space-y-6 animate-fade-rise animate-delay-1">
      <section aria-labelledby="you-passport">
        <h2 id="you-passport" className="type-section">
          Stay passport
        </h2>
        <p className="mt-1 type-body-sm text-text-secondary">
          Stamps as you read House sections.{" "}
          {state.earned.length}/{HOUSE_BADGES.length} collected
          {showWheel && unlocked ? " · wheel unlocked" : ""}.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2" aria-label="Passport stamps">
          {HOUSE_BADGES.map((badge) => {
            const got = state.earned.includes(badge.id);
            return (
              <li key={badge.id}>
                <span
                  className={`house-badge house-badge--passport house-badge--${badge.tone}${got ? " house-badge--earned" : ""}`}
                >
                  {badge.title}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {showWheel ? (
      <section
        className="rounded-[var(--radius-lg)] border border-border bg-surface-elevated/90 px-4 py-5"
        aria-label="House reward wheel"
      >
        <p className="type-label text-text-muted">House wheel</p>
        <h2 className="mt-1 type-card">
          {done
            ? "Perk unlocked"
            : unlocked
              ? "Spin for a house perk"
              : "Locked until all stamps"}
        </h2>
        <p className="mt-1 type-caption max-w-sm">
          {done
            ? prize.detail
            : unlocked
              ? "Demo spin — show reception if you claim a perk."
              : `Read every House section to unlock (${state.earned.length}/${HOUSE_BADGES.length}).`}
        </p>

        <div className="mt-6 flex flex-col items-center gap-5">
          <div
            className={`house-wheel house-wheel--icons${unlocked ? "" : " house-wheel--locked"}${spinning ? " house-wheel--spinning" : ""}`}
            style={{ ["--wheel-rot" as string]: `${rotation}deg` }}
            role="img"
            aria-label={
              done
                ? `Won ${prize.label}`
                : unlocked
                  ? "Reward wheel ready to spin"
                  : "Reward wheel locked"
            }
          >
            <div className="house-wheel__disc">
              {WHEEL_PRIZES.map((p, i) => (
                <span
                  key={p.id}
                  className="house-wheel__icon"
                  style={{
                    ["--i" as string]: String(i),
                    ["--n" as string]: String(n),
                  }}
                  title={p.label}
                >
                  <PrizeIcon icon={p.icon} />
                </span>
              ))}
            </div>
            <div className="house-wheel__hub" aria-hidden />
            <div className="house-wheel__pin" aria-hidden />
          </div>

          {done ? (
            <p className="type-section text-center text-accent-primary">
              {prize.label}
            </p>
          ) : (
            <button
              type="button"
              disabled={!unlocked || spinning}
              onClick={onSpin}
              className="bg-accent-primary px-6 py-3 type-body-sm font-semibold text-text-on-accent disabled:cursor-not-allowed disabled:opacity-45"
              style={{ borderRadius: "var(--radius-control)" }}
            >
              {!unlocked
                ? "Wheel locked"
                : spinning
                  ? "Spinning…"
                  : "Spin the wheel"}
            </button>
          )}
        </div>
      </section>
      ) : null}
    </div>
  );
}

/** @deprecated — use YouRewardsPanel */
export function YouBadgesPanel({
  stayId,
  hostelId = "hst_garden_mad",
}: {
  stayId: string;
  hostelId?: string;
}) {
  return <YouRewardsPanel stayId={stayId} hostelId={hostelId} />;
}
