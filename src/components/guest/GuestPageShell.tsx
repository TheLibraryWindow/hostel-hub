import type { ReactNode } from "react";
import { AmbientLights } from "@/components/guest/AmbientLights";
import { GuestMobileNav } from "@/components/guest/GuestMobileNav";

export function GuestPageShell({
  children,
  showNav = true,
  layout = "default",
}: {
  children: ReactNode;
  showNav?: boolean;
  /** `map` = full-bleed viewport layout (Explore). */
  layout?: "default" | "map";
}) {
  if (layout === "map") {
    return (
      <div className="relative min-h-full bg-background text-text-primary">
        <AmbientLights />
        <div className="relative z-[1] w-full">{children}</div>
        {showNav ? <GuestMobileNav /> : null}
      </div>
    );
  }

  return (
    <div className="relative min-h-full bg-background text-text-primary">
      <AmbientLights />
      <div
        className={`relative z-[1] mx-auto w-full max-w-lg px-[var(--page-pad)] pt-6 ${showNav ? "pb-guest-nav" : "pb-10"}`}
      >
        {children}
      </div>
      {showNav ? <GuestMobileNav /> : null}
    </div>
  );
}
