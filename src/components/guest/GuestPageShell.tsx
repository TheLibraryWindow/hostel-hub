import type { ReactNode } from "react";
import { AmbientLights } from "@/components/guest/AmbientLights";
import { DemoToolbar } from "@/components/demo/DemoToolbar";
import { GuestAppearanceProvider } from "@/components/guest/GuestAppearanceProvider";
import { GuestMobileNav } from "@/components/guest/GuestMobileNav";

export function GuestPageShell({
  children,
  showNav = true,
  layout = "default",
  hostelId = "hst_garden_mad",
}: {
  children: ReactNode;
  showNav?: boolean;
  layout?: "default" | "map";
  /** Hostel for appearance tokens (colours, name, bubbles). */
  hostelId?: string;
}) {
  if (layout === "map") {
    return (
      <GuestAppearanceProvider hostelId={hostelId}>
        <div className="demo-app-shell guest-app guest-app--map relative flex h-[100dvh] max-h-[100dvh] flex-col overflow-hidden bg-background text-text-primary">
          <DemoToolbar activeRole="guest" />
          <div className="guest-app__body relative z-[1] min-h-0 flex-1">
            {showNav ? <GuestMobileNav /> : null}
            <AmbientLights />
            <div className="guest-shell guest-shell--map relative min-h-0 flex-1">
              {children}
            </div>
          </div>
        </div>
      </GuestAppearanceProvider>
    );
  }

  return (
    <GuestAppearanceProvider hostelId={hostelId}>
      <div className="demo-app-shell guest-app relative min-h-full bg-background text-text-primary">
        <DemoToolbar activeRole="guest" />
        <div className="guest-app__body">
          {showNav ? <GuestMobileNav /> : null}
          <AmbientLights />
          <div
            className={`guest-shell relative z-[1] ${showNav ? "pb-guest-nav" : "pb-10"}`}
          >
            <div className="guest-shell__content px-[var(--page-pad)] pt-4">
              {children}
            </div>
          </div>
        </div>
      </div>
    </GuestAppearanceProvider>
  );
}
