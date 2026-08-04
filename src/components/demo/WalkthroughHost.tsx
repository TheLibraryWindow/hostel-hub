"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { WalkthroughCoach } from "@/components/demo/WalkthroughCoach";
import {
  clearWalkthroughClient,
  loadWalkthroughState,
  saveWalkthroughState,
  WALKTHROUGH_STEPS,
  type WalkthroughState,
} from "@/lib/demo-walkthrough";
import {
  clearWalkthroughGuestSession,
  endWalkthrough,
  ensureWalkthroughStaffSession,
  restartWalkthrough,
  walkthroughAssignBed,
  walkthroughCheckIn,
  walkthroughSignInGuest,
} from "@/lib/walkthrough-actions";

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
    if (ensure === "assign-bed") {
      const result = await walkthroughAssignBed(next.reservationId);
      if (result.error) return { state: next, error: result.error };
    }
    if (ensure === "check-in") {
      const result = await walkthroughCheckIn(next.reservationId);
      if (result.error) return { state: next, error: result.error };
      if (result.pin) next = { ...next, pin: result.pin };
    }
    if (ensure === "guest-session") {
      if (!next.pin) {
        const checked = await walkthroughCheckIn(next.reservationId);
        if (checked.error) return { state: next, error: checked.error };
        if (checked.pin) next = { ...next, pin: checked.pin };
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
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    const loaded = loadWalkthroughState();
    if (loaded) {
      setState(loaded);
      document.documentElement.classList.add("walkthrough-active");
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
        const prepared = await runEnsures(base, clamped);
        if (prepared.error) {
          setError(prepared.error);
          return;
        }
        const nextState = { ...prepared.state, stepIndex: clamped };
        saveWalkthroughState(nextState);
        setState(nextState);
        const step = WALKTHROUGH_STEPS[clamped];
        router.push(step.path(nextState));
        router.refresh();
      });
    },
    [router],
  );

  const goToStepRef = useRef(goToStep);
  goToStepRef.current = goToStep;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const current = stateRef.current;
      if (!current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        if (current.stepIndex < WALKTHROUGH_STEPS.length - 1) {
          goToStepRef.current(current.stepIndex + 1, current);
        }
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        if (current.stepIndex > 0) {
          goToStepRef.current(current.stepIndex - 1, current);
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!hydrated || !state) return null;

  const step = WALKTHROUGH_STEPS[state.stepIndex];
  if (!step) return null;

  const showPin =
    Boolean(state.pin) &&
    (step.id === "guest-access" || step.id === "guest-house");

  return (
    <WalkthroughCoach
      title={step.title}
      body={step.body}
      stepIndex={state.stepIndex}
      stepCount={WALKTHROUGH_STEPS.length}
      pin={showPin ? state.pin : undefined}
      spotlight={step.spotlight}
      isFirst={state.stepIndex === 0}
      isLast={state.stepIndex === WALKTHROUGH_STEPS.length - 1}
      busy={busy}
      error={error}
      onBack={() => goToStep(state.stepIndex - 1, state)}
      onNext={() => goToStep(state.stepIndex + 1, state)}
      onEnd={() => {
        clearWalkthroughClient();
        setState(null);
        void endWalkthrough();
      }}
      onReplay={() => {
        startBusy(async () => {
          setError(null);
          const result = await restartWalkthrough();
          if (result.error || !result.state) {
            setError(result.error ?? "Couldn’t restart the walkthrough.");
            return;
          }
          saveWalkthroughState(result.state);
          setState(result.state);
          router.push(WALKTHROUGH_STEPS[0].path(result.state));
          router.refresh();
        });
      }}
    />
  );
}
