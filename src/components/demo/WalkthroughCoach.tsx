"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { WalkthroughSpotlight } from "@/components/demo/WalkthroughSpotlight";

export function WalkthroughCoach({
  title,
  body,
  stepIndex,
  stepCount,
  pin,
  spotlight,
  isFirst,
  isLast,
  busy,
  error,
  onBack,
  onNext,
  onEnd,
  onReplay,
}: {
  title: string;
  body: string;
  stepIndex: number;
  stepCount: number;
  pin?: string;
  spotlight?: string | null;
  isFirst: boolean;
  isLast: boolean;
  busy: boolean;
  error?: string | null;
  onBack: () => void;
  onNext: () => void;
  onEnd: () => void;
  onReplay: () => void;
}) {
  const router = useRouter();
  const [, startEnd] = useTransition();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const coach = (
    <div
      className="walkthrough-coach"
      role="dialog"
      aria-label="App walkthrough"
    >
      <div className="walkthrough-coach__card">
        <div className="walkthrough-coach__meta">
          <p className="walkthrough-coach__eyebrow">Walkthrough</p>
          <p className="walkthrough-coach__count" aria-live="polite">
            {stepIndex + 1} / {stepCount}
          </p>
        </div>
        <div key={stepIndex} className="walkthrough-coach__copy">
          <h2 className="walkthrough-coach__title">{title}</h2>
          <p className="walkthrough-coach__body">{body}</p>
          {pin ? (
            <p className="walkthrough-coach__pin" aria-label="Stay PIN">
              PIN <code>{pin}</code>
            </p>
          ) : null}
        </div>
        {error ? (
          <p className="walkthrough-coach__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="walkthrough-coach__actions">
          <button
            type="button"
            className="walkthrough-coach__link"
            disabled={busy}
            onClick={() => {
              startEnd(() => {
                onEnd();
                router.push("/");
              });
            }}
          >
            End
          </button>
          <div className="walkthrough-coach__nav">
            {!isFirst ? (
              <button
                type="button"
                className="walkthrough-coach__btn"
                disabled={busy}
                onClick={onBack}
              >
                Back
              </button>
            ) : (
              <span className="walkthrough-coach__spacer" />
            )}
            {isLast ? (
              <button
                type="button"
                className="walkthrough-coach__btn walkthrough-coach__btn--primary"
                disabled={busy}
                onClick={onReplay}
              >
                {busy ? "Restarting…" : "Replay"}
              </button>
            ) : (
              <button
                type="button"
                className="walkthrough-coach__btn walkthrough-coach__btn--primary"
                disabled={busy}
                onClick={onNext}
              >
                {busy ? "…" : "Next"}
              </button>
            )}
          </div>
        </div>
        <p className="walkthrough-coach__hint">
          Arrow keys work too ·{" "}
          <Link href="/" className="underline underline-offset-2">
            HostelHub
          </Link>
        </p>
      </div>
    </div>
  );

  return (
    <>
      <WalkthroughSpotlight target={spotlight} />
      {mounted ? createPortal(coach, document.body) : null}
    </>
  );
}
