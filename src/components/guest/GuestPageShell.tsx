import type { ReactNode } from "react";
import { AmbientLights } from "@/components/guest/AmbientLights";
import { BrandMark } from "@/components/BrandMark";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { WalkthroughHost } from "@/components/demo/WalkthroughHost";
import { GuestAppearanceProvider } from "@/components/guest/GuestAppearanceProvider";
import { GuestChapterScrollComplete } from "@/components/guest/GuestChapterScrollComplete";
import { GuestMobileNav } from "@/components/guest/GuestMobileNav";
import { GuestTopBrand } from "@/components/guest/GuestTopBrand";
import { DEFAULT_DISPLAY_NAME } from "@/data/demo/guest-appearance";
import type { GuestChapter } from "@/data/demo/badge-store";

export function GuestPageShell({
  children,
  showNav = true,
  layout = "default",
  hostelId = "hst_garden_mad",
  hostelName = DEFAULT_DISPLAY_NAME,
  /** When false, top-left shows HostelHub (e.g. unlock before a stay is known). */
  brandedAsHostel = true,
  stayId,
  chapter,
}: {
  children: ReactNode;
  showNav?: boolean;
  layout?: "default" | "map" | "gate";
  /** Hostel for appearance tokens (colours, name, bubbles). */
  hostelId?: string;
  /** Server hostel name fallback when appearance has no displayName. */
  hostelName?: string;
  brandedAsHostel?: boolean;
  /** When set with chapter, scrolling to the page bottom completes explore progress. */
  stayId?: string;
  chapter?: GuestChapter;
}) {
  const chapterBeacon =
    stayId && chapter ? (
      <GuestChapterScrollComplete stayId={stayId} chapter={chapter} />
    ) : null;

  const topBrand = brandedAsHostel ? (
    <GuestTopBrand hostelId={hostelId} fallbackName={hostelName} />
  ) : (
    <div className="guest-top-brand">
      <BrandMark
        label="HostelHub"
        href="/guest/access"
        homeLabel="Guest access"
      />
    </div>
  );

  if (layout === "map") {
    return (
      <GuestAppearanceProvider hostelId={hostelId}>
        <div className="demo-app-shell guest-app guest-app--map relative flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden bg-background text-text-primary">
          <DemoToolbar activeRole="guest" />
          <div className="guest-app__body relative z-[1] min-h-0 flex-1">
            {showNav ? (
              <GuestMobileNav hostelId={hostelId} fallbackName={hostelName} />
            ) : null}
            <AmbientLights />
            <div className="guest-shell guest-shell--map relative min-h-0 flex-1">
              {brandedAsHostel ? (
                <GuestTopBrand
                  hostelId={hostelId}
                  fallbackName={hostelName}
                  className="guest-top-brand guest-top-brand--map absolute left-[var(--page-pad)] top-3 z-20"
                />
              ) : (
                <div className="guest-top-brand guest-top-brand--map absolute left-[var(--page-pad)] top-3 z-20">
                  <BrandMark
        label="HostelHub"
        href="/guest/access"
        homeLabel="Guest access"
      />
                </div>
              )}
              {children}
              {chapterBeacon}
            </div>
          </div>
          <WalkthroughHost />
        </div>
      </GuestAppearanceProvider>
    );
  }

  return (
    <GuestAppearanceProvider hostelId={hostelId}>
      <div className="demo-app-shell guest-app relative min-h-full bg-background text-text-primary">
        <DemoToolbar activeRole="guest" />
        <div className="guest-app__body">
          {showNav ? (
            <GuestMobileNav hostelId={hostelId} fallbackName={hostelName} />
          ) : null}
          <AmbientLights />
          <div
            className={`guest-shell relative z-[1] ${layout === "gate" ? "guest-shell--gate" : ""} ${showNav ? "pb-guest-nav" : "pb-10"}`}
          >
            <div className="guest-shell__content px-[var(--page-pad)] pt-4">
              {topBrand}
              {children}
              {chapterBeacon}
            </div>
          </div>
        </div>
        <WalkthroughHost />
      </div>
    </GuestAppearanceProvider>
  );
}
