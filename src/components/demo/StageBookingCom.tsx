"use client";

import { WalkthroughHost } from "@/components/demo/WalkthroughHost";
import { loadWalkthroughState } from "@/lib/demo-walkthrough";
import { useEffect, useState } from "react";

/** Booking.com-style confirmation — not HostelHub UI. */
export function StageBookingCom() {
  const [guest, setGuest] = useState("Alex");

  useEffect(() => {
    const state = loadWalkthroughState();
    if (state?.guestName) setGuest(state.guestName.split(" ")[0]);
  }, []);

  return (
    <div className="demo-stage min-h-[100dvh]">
      <div className="demo-stage__frame" data-tour="stage-booking">
        <header className="demo-stage-booking__top">
          <span className="demo-stage-booking__logo">Booking.com</span>
          <span className="demo-stage-booking__badge">Confirmed</span>
        </header>
        <p className="demo-stage-booking__eyebrow">Booking confirmation</p>
        <h1 className="demo-stage-booking__title">You&apos;re going to Madrid!</h1>
        <p className="demo-stage-booking__lead">
          Hi {guest} — your reservation at{" "}
          <strong>The Garden Hostel Madrid</strong> is confirmed.
        </p>
        <dl className="demo-stage-booking__facts">
          <div>
            <dt>Check-in</dt>
            <dd>Tonight · from 15:00</dd>
          </div>
          <div>
            <dt>Check-out</dt>
            <dd>In 2 nights · by 11:00</dd>
          </div>
          <div>
            <dt>Room</dt>
            <dd>6-bed mixed dorm · 1 guest</dd>
          </div>
          <div>
            <dt>Confirmation</dt>
            <dd>BK-4829103</dd>
          </div>
        </dl>
        <p className="demo-stage-booking__note">
          The hostel will email you separately with their guest phone page.
          Your unlock code is only given at reception — not in this Booking.com
          message.
        </p>
      </div>
      <WalkthroughHost />
    </div>
  );
}
