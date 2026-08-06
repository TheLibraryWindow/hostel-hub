"use client";

import { WalkthroughHost } from "@/components/demo/WalkthroughHost";
import {
  loadWalkthroughState,
  WALKTHROUGH_ADVANCE_EVENT,
} from "@/lib/demo-walkthrough";
import { useEffect, useState } from "react";

/** Hostel confirmation email mock — CTA opens the real trip page on Next. */
export function StageHostelEmail() {
  const [guest, setGuest] = useState("Alex");

  useEffect(() => {
    const state = loadWalkthroughState();
    if (state?.guestName) setGuest(state.guestName.split(" ")[0]);
  }, []);

  return (
    <div className="demo-stage min-h-[100dvh]">
      <div className="demo-stage__frame demo-stage__frame--mail">
        <header className="demo-stage-mail__chrome">
          <span>Inbox</span>
          <span>Garden Hostel</span>
        </header>
        <p className="demo-stage-mail__from">
          From <strong>stay@gardenhostel.demo</strong>
        </p>
        <h1 className="demo-stage-mail__subject">
          {guest}, your trip page is ready
        </h1>
        <p className="demo-stage-mail__body">
          Thanks for booking The Garden Hostel Madrid. Open your guest page for
          the address, dates, and what happens when you arrive.
        </p>
        <p className="demo-stage-mail__body">
          We&apos;ll give you a 6-digit unlock code at reception — it&apos;s not
          in this email on purpose.
        </p>
        <div data-tour="stage-email-cta" className="demo-stage-mail__cta-wrap">
          <button
            type="button"
            className="demo-stage-mail__cta"
            onClick={() => {
              window.dispatchEvent(new Event(WALKTHROUGH_ADVANCE_EVENT));
            }}
          >
            Open our guest app
          </button>
        </div>
        <p className="demo-stage-mail__footer">Garden Hostel · Lavapiés, Madrid</p>
      </div>
      <WalkthroughHost />
    </div>
  );
}
