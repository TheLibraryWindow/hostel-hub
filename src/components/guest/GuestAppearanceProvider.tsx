"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  accentTokens,
  getGuestAppearance,
  subscribeGuestAppearance,
  type GuestAppearance,
} from "@/data/demo/guest-appearance";

const Ctx = createContext<GuestAppearance | null>(null);

export function useGuestAppearance(hostelId: string): GuestAppearance {
  const ctx = useContext(Ctx);
  const [local, setLocal] = useState(() => getGuestAppearance(hostelId));

  useEffect(() => {
    setLocal(getGuestAppearance(hostelId));
    return subscribeGuestAppearance(hostelId, setLocal);
  }, [hostelId]);

  if (ctx && ctx.hostelId === hostelId) return ctx;
  return local;
}

export function GuestAppearanceProvider({
  hostelId,
  children,
}: {
  hostelId: string;
  children: ReactNode;
}) {
  const [appearance, setAppearance] = useState(() =>
    getGuestAppearance(hostelId),
  );

  useEffect(() => {
    setAppearance(getGuestAppearance(hostelId));
    return subscribeGuestAppearance(hostelId, setAppearance);
  }, [hostelId]);

  const style = useMemo(
    () =>
      accentTokens(
        appearance.accentPrimary,
        appearance.accentSecondary,
      ) as CSSProperties,
    [appearance.accentPrimary, appearance.accentSecondary],
  );

  return (
    <Ctx.Provider value={appearance}>
      <div className="guest-theme-root min-h-full" style={style}>
        {children}
      </div>
    </Ctx.Provider>
  );
}

/** Live hostel display name from staff customizer. */
export function useHostelDisplayName(
  hostelId: string,
  fallback: string,
): string {
  const a = useGuestAppearance(hostelId);
  return a.displayName.trim() || fallback;
}
