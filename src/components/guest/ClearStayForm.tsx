"use client";

import { clearHouseRewards } from "@/data/demo/badge-store";
import { clearGuestSession } from "@/lib/guest-actions";

export function ClearStayForm({ stayId }: { stayId: string }) {
  return (
    <form
      action={clearGuestSession}
      onSubmit={() => clearHouseRewards(stayId)}
      className="mt-8"
      data-tour="guest-clear-stay"
    >
      <button
        type="submit"
        className="w-full border border-border-strong px-5 py-3.5 type-body-sm font-medium text-text-secondary"
        style={{ borderRadius: "var(--radius-control)" }}
      >
        Remove stay from this device
      </button>
    </form>
  );
}
