"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { createPortal } from "react-dom";
import { HostelChatWidget } from "@/components/chat/HostelChatWidget";
import { WalkthroughCoach } from "@/components/demo/WalkthroughCoach";
import { WalkthroughNavLock } from "@/components/demo/WalkthroughNavLock";
import {
  clearWalkthroughClient,
  loadWalkthroughState,
  saveWalkthroughState,
  WALKTHROUGH_ADVANCE_EVENT,
  WALKTHROUGH_STEPS,
  type WalkthroughState,
} from "@/lib/demo-walkthrough";
import {
  clearWalkthroughGuestSession,
  endWalkthrough,
  ensureWalkthroughNeedsBedBooking,
  ensureWalkthroughStaffSession,
  ensureWalkthroughTripBooking,
  restartWalkthrough,
  walkthroughAssignBed,
  walkthroughCheckIn,
  walkthroughSignInGuest,
  type WalkthroughActionResult,
} from "@/lib/walkthrough-actions";

const FADE_MS = 220;
const SETTLE_MS = 80;

function sleep(ms: number) {
  return new Promise<void>((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function applyActionResult(
  state: WalkthroughState,
  result: WalkthroughActionResult,
): WalkthroughState {
  const reservationChanged = Boolean(
    result.reservationId && result.reservationId !== state.reservationId,
  );
  return {
    ...state,
    reservationId: result.reservationId ?? state.reservationId,
    tripToken: result.tripToken ?? state.tripToken,
    tripPath: result.tripPath ?? state.tripPath,
    // Fresh Needs-bed booking must drop a stale PIN from an earlier run.
    pin: reservationChanged ? (result.pin ?? "") : result.pin || state.pin,
  };
}

async function runEnsures(
  state: WalkthroughState,
  stepIndex: number,
): Promise<{ state: WalkthroughState; error?: string }> {
  const step = WALKTHROUGH_STEPS[stepIndex];
  if (!step?.ensure?.length) return { state };

  let next = { ...state };
  for (const ensure of step.ensure) {
    if (ensure === "clear-guest") {
      const result = await clearWalkthroughGuestSession();
      if (result.error) return { state: next, error: result.error };
    }
    if (ensure === "staff-session") {
      const result = await ensureWalkthroughStaffSession();
      if (result.error) return { state: next, error: result.error };
    }
    if (ensure === "trip-booking") {
      const result = await ensureWalkthroughTripBooking(
        next.reservationId,
        next.tripToken,
        next.guestName,
      );
      if (result.error) return { state: next, error: result.error };
      next = applyActionResult(next, result);
    }
    if (ensure === "needs-bed-booking") {
      const result = await ensureWalkthroughNeedsBedBooking(
        next.reservationId,
        next.tripToken,
        next.guestName,
      );
      if (result.error) return { state: next, error: result.error };
      next = applyActionResult(next, result);
    }
    if (ensure === "assign-bed") {
      const result = await walkthroughAssignBed(
        next.reservationId,
        next.tripToken,
        next.guestName,
      );
      if (result.error) return { state: next, error: result.error };
      next = applyActionResult(next, result);
    }
    if (ensure === "check-in") {
      const result = await walkthroughCheckIn(
        next.reservationId,
        next.tripToken,
        next.guestName,
      );
      if (result.error) return { state: next, error: result.error };
      next = applyActionResult(next, result);
    }
    if (ensure === "guest-session") {
      if (!next.pin) {
        const checked = await walkthroughCheckIn(
          next.reservationId,
          next.tripToken,
          next.guestName,
        );
        if (checked.error) return { state: next, error: checked.error };
        next = applyActionResult(next, checked);
      }
      const result = await walkthroughSignInGuest(next.pin);
      if (result.error) return { state: next, error: result.error };
    }
  }
  return { state: next };
}

/** Mounted from guest/staff shells — survives route changes while walkthrough is active. */
export function WalkthroughHost() {
  const router = useRouter();
  const [state, setState] = useState<WalkthroughState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, startBusy] = useTransition();
  const [hydrated, setHydrated] = useState(false);
  const [fading, setFading] = useState(false);
  const [mounted, setMounted] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const loaded = loadWalkthroughState();
    const root = document.documentElement;
    if (loaded) {
      setState(loaded);
      root.classList.add("walkthrough-active");
      // Stage pages omit DemoToolbar — still apply saved phone/desktop frame.
      const view = window.localStorage.getItem("hh_demo_viewport");
      const narrow = window.matchMedia("(max-width: 480px)").matches;
      root.classList.remove("demo-view-phone", "demo-view-desktop");
      if (narrow) {
        root.classList.add("demo-view-desktop");
      } else {
        root.classList.add(
          view === "phone" ? "demo-view-phone" : "demo-view-desktop",
        );
      }
    } else {
      // Clear a stuck class from a prior session (storage cleared, class left).
      root.classList.remove("walkthrough-active");
    }
    setHydrated(true);
  }, []);

  const goToStep = useCallback(
    (nextIndex: number, base: WalkthroughState) => {
      startBusy(async () => {
        setError(null);
        const clamped = Math.max(
          0,
          Math.min(WALKTHROUGH_STEPS.length - 1, nextIndex),
        );

        setFading(true);
        await sleep(FADE_MS);

        const prepared = await runEnsures(base, clamped);
        if (prepared.error) {
          setError(prepared.error);
          setFading(false);
          return;
        }
        const nextState = { ...prepared.state, stepIndex: clamped };
        saveWalkthroughState(nextState);
        setState(nextState);
        const step = WALKTHROUGH_STEPS[clamped];
        router.push(step.path(nextState));
        router.refresh();

        await sleep(SETTLE_MS);
        setFading(false);
      });
    },
    [router],
  );

  const goToStepRef = useRef(goToStep);
  goToStepRef.current = goToStep;

  useEffect(() => {
    function advance() {
      const current = stateRef.current;
      if (!current) return;
      if (current.stepIndex < WALKTHROUGH_STEPS.length - 1) {
        goToStepRef.current(current.stepIndex + 1, current);
      }
    }

    function onKey(e: KeyboardEvent) {
      const current = stateRef.current;
      if (!current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        advance();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (current.stepIndex > 0) {
          goToStepRef.current(current.stepIndex - 1, current);
        }
      }
    }

    window.addEventListener("keydown", onKey);
    window.addEventListener(WALKTHROUGH_ADVANCE_EVENT, advance);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(WALKTHROUGH_ADVANCE_EVENT, advance);
    };
  }, []);

  const leaveDemo = useCallback(() => {
    clearWalkthroughClient();
    setState(null);
    void endWalkthrough();
    router.push("/");
  }, [router]);

  if (!hydrated || !state) return null;

  const step = WALKTHROUGH_STEPS[state.stepIndex];
  if (!step) return null;

  const isLast = state.stepIndex === WALKTHROUGH_STEPS.length - 1;

  const showPin =
    Boolean(state.pin) &&
    (step.id === "guest-access" || step.id === "guest-house");

  const fadeOverlay = mounted ? (
    createPortal(
      <div
        className={`walkthrough-step-fade${fading ? " is-active" : ""}`}
        aria-hidden
      />,
      document.body,
    )
  ) : null;

  return (
    <>
      {fadeOverlay}
      <WalkthroughNavLock active onLeaveDemo={leaveDemo} />
      <WalkthroughCoach
        title={step.title}
        body={step.body}
        stepIndex={state.stepIndex}
        stepCount={WALKTHROUGH_STEPS.length}
        pin={showPin ? state.pin : undefined}
        spotlight={step.spotlight}
        isFirst={state.stepIndex === 0}
        isLast={isLast}
        busy={busy}
        error={error}
        onBack={() => goToStep(state.stepIndex - 1, state)}
        onNext={() => goToStep(state.stepIndex + 1, state)}
        onEnd={leaveDemo}
        onReplay={() => {
          startBusy(async () => {
            setError(null);
            setFading(true);
            await sleep(FADE_MS);
            const result = await restartWalkthrough();
            if (result.error || !result.state) {
              setError(result.error ?? "Couldn’t restart the walkthrough.");
              setFading(false);
              return;
            }
            saveWalkthroughState(result.state);
            setState(result.state);
            router.push(WALKTHROUGH_STEPS[0].path(result.state));
            router.refresh();
            await sleep(SETTLE_MS);
            setFading(false);
          });
        }}
      />
      {isLast ? (
        <HostelChatWidget
          autoOpen
          greeting="Any questions about what you just saw? I’m the HostelHub face — ask me anything."
        />
      ) : null}
    </>
  );
}
