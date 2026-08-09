"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import {
  clearWalkthroughClient,
  saveWalkthroughState,
  WALKTHROUGH_STEPS,
} from "@/lib/demo-walkthrough";
import { startWalkthrough } from "@/lib/walkthrough-actions";

/** `/demo` entry — seeds a booking and jumps into the live trip page. */
export function AppWalkthrough() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    start(async () => {
      try {
        clearWalkthroughClient();
        const result = await startWalkthrough();
        if (cancelled) return;
        if (result.error || !result.state) {
          setError(result.error ?? "Couldn’t start the walkthrough.");
          return;
        }
        saveWalkthroughState(result.state);
        router.replace(WALKTHROUGH_STEPS[0].path(result.state));
        router.refresh();
      } catch (err) {
        if (cancelled) return;
        const message =
          err instanceof Error && err.message
            ? err.message
            : "Couldn’t start the walkthrough.";
        setError(message);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [router, attempt, start]);

  return (
    <div className="walkthrough-boot min-h-[100dvh]">
      <div className="walkthrough-boot__card">
        <p className="walkthrough-boot__eyebrow">HostelHub</p>
        <h1 className="walkthrough-boot__title">See a full guest stay</h1>
        <p className="walkthrough-boot__body">
          {pending || !error
            ? "Starting from an online booking, through reception, onto their phone…"
            : error}
        </p>
        {error ? (
          <div className="walkthrough-boot__actions">
            <button
              type="button"
              className="walkthrough-coach__btn walkthrough-coach__btn--primary"
              onClick={() => {
                setError(null);
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
            <Link href="/" className="walkthrough-coach__link">
              Back home
            </Link>
          </div>
        ) : (
          <p className="walkthrough-boot__hint" aria-live="polite">
            Preparing trip…
          </p>
        )}
      </div>
    </div>
  );
}
