"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import {
  bookSalesDemoStay,
  resetSalesDemoBookings,
  type SalesBookState,
} from "@/lib/sales-demo-actions";

type FrameId =
  | "hook"
  | "arrivals-booking"
  | "hostel-email"
  | "phone-trip"
  | "desk-pin"
  | "guest-experience"
  | "checkout"
  | "admin-ops"
  | "admin-events"
  | "admin-brand"
  | "admin-settings"
  | "close";

type HighlightId =
  | "hook-cta"
  | "arrivals-list"
  | "email-cta"
  | "trip-lock"
  | "pin-grant"
  | "house-grid"
  | "checkout-split"
  | "ops-list"
  | "events-cal"
  | "brand-swatches"
  | "settings-list"
  | "close-pair";

type Slide = {
  id: string;
  arc: string;
  caption: string;
  line: string;
  frame: FrameId;
  layout: "phone" | "dual";
  highlight: HighlightId;
};

const SLIDES: Slide[] = [
  {
    id: "hook",
    arc: "Booking → Check-in → Guest experience → Your desk",
    caption: "Everything after the booking — in one place.",
    line: "Their app on the guest phone. Your desk for arrivals, ops, and branding.",
    frame: "hook",
    layout: "phone",
    highlight: "hook-cta",
  },
  {
    id: "arrivals",
    arc: "Booking",
    caption: "Bookings land on your desk.",
    line: "Several arrivals at once — Booking.com, Airbnb, phone — all waiting for a bed.",
    frame: "arrivals-booking",
    layout: "phone",
    highlight: "arrivals-list",
  },
  {
    id: "email",
    arc: "Booking",
    caption: "Your hostel emails them.",
    line: "From Garden Hostel — a link to your guest app. No PIN in the email.",
    frame: "hostel-email",
    layout: "phone",
    highlight: "email-cta",
  },
  {
    id: "trip",
    arc: "Booking",
    caption: "They open your app.",
    line: "Your colours, your name, your choices for what’s on. PIN locked until check-in.",
    frame: "phone-trip",
    layout: "phone",
    highlight: "trip-lock",
  },
  {
    id: "pin",
    arc: "Check-in",
    caption: "Check-in grants the PIN.",
    line: "That’s when the guest experience unlocks — hand them the code at reception.",
    frame: "desk-pin",
    layout: "phone",
    highlight: "pin-grant",
  },
  {
    id: "guest",
    arc: "Guest experience",
    caption: "The full stay on their phone.",
    line: "House, Out, People, rewards — in your hostel’s look.",
    frame: "guest-experience",
    layout: "phone",
    highlight: "house-grid",
  },
  {
    id: "checkout",
    arc: "Guest experience",
    caption: "They check out.",
    line: "PIN revoked, bed free. Next guest gets a new PIN.",
    frame: "checkout",
    layout: "phone",
    highlight: "checkout-split",
  },
  {
    id: "ops",
    arc: "Your desk",
    caption: "House ops on one screen.",
    line: "Handover, faults, turns, requests — what the floor needs.",
    frame: "admin-ops",
    layout: "phone",
    highlight: "ops-list",
  },
  {
    id: "events",
    arc: "Your desk",
    caption: "What’s on tonight.",
    line: "You publish once. It shows on guest Out.",
    frame: "admin-events",
    layout: "phone",
    highlight: "events-cal",
  },
  {
    id: "brand",
    arc: "Your desk",
    caption: "It looks like their hostel — not HostelHub.",
    line: "Colours and modules you choose. Guests never feel a generic app.",
    frame: "admin-brand",
    layout: "dual",
    highlight: "brand-swatches",
  },
  {
    id: "settings",
    arc: "Your desk",
    caption: "You run the house.",
    line: "Modules, roles, plan — package what you need.",
    frame: "admin-settings",
    layout: "phone",
    highlight: "settings-list",
  },
  {
    id: "close",
    arc: "Booking → Check-in → Guest experience → Your desk",
    caption: "One product. Both sides of the desk.",
    line: "Guest phone and staff phone — same hostel, same night.",
    frame: "close",
    layout: "dual",
    highlight: "close-pair",
  },
];

const EXAMPLE_ARRIVALS = [
  { name: "Alex", channel: "Booking.com", detail: "6-bed mixed · tonight" },
  { name: "Sofia", channel: "Airbnb", detail: "4-bed female · tonight" },
  { name: "Tom", channel: "Manual", detail: "Private · tomorrow" },
  { name: "Yuki", channel: "Booking.com", detail: "6-bed mixed · tomorrow" },
] as const;

const DEMO_PIN = "847291";
const NEXT_PIN = "503814";
const BED_LABEL = "Dorm 3 · Bed B";
const PREVIEW_TOAST = "Not available in this preview — open the live app.";
const NARROW_MQ = "(max-width: 899px)";

function formatRange(arrival?: string, departure?: string) {
  if (arrival && departure) return `${arrival} → ${departure}`;
  return "Tonight → Wednesday";
}

type GuestInfo = {
  name: string;
  email: string;
  hostelName: string;
  arrivalLabel: string;
  departureLabel: string;
};

function CoachSpot({
  id,
  active,
  className,
  children,
}: {
  id: HighlightId;
  active: HighlightId;
  className?: string;
  children: ReactNode;
}) {
  const on = id === active;
  return (
    <div
      className={`pitch-coach__spot${on ? " pitch-coach__spot--on" : ""}${className ? ` ${className}` : ""}`}
      data-coach={id}
    >
      {children}
    </div>
  );
}

export function SalesPitchTheater() {
  const [index, setIndex] = useState(0);
  const [isNarrow, setIsNarrow] = useState(false);
  const [guest, setGuest] = useState<GuestInfo>({
    name: "Alex",
    email: "alex@traveller.demo",
    hostelName: "Garden Hostel",
    arrivalLabel: "",
    departureLabel: "",
  });
  const [toast, setToast] = useState<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bookedRef = useRef(false);
  const [, startBook] = useTransition();
  const [restarting, startRestart] = useTransition();

  const slide = SLIDES[index];
  const isFirst = index === 0;
  const isLast = index === SLIDES.length - 1;

  useEffect(() => {
    const mq = window.matchMedia(NARROW_MQ);
    const sync = () => setIsNarrow(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  const showPreviewToast = useCallback(() => {
    setToast(PREVIEW_TOAST);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }, []);

  function ensureBooking() {
    if (bookedRef.current) return;
    bookedRef.current = true;
    startBook(async () => {
      const fd = new FormData();
      fd.set("guestName", "Alex");
      fd.set("guestEmail", "alex@traveller.demo");
      fd.set("nights", "2");
      const result: SalesBookState = await bookSalesDemoStay({}, fd);
      if (result.success) {
        setGuest({
          name: result.guestName ?? "Alex",
          email: result.guestEmail ?? "alex@traveller.demo",
          hostelName: result.hostelName ?? "Garden Hostel",
          arrivalLabel: result.arrivalLabel ?? "",
          departureLabel: result.departureLabel ?? "",
        });
      }
    });
  }

  function go(nextIndex: number) {
    const clamped = Math.max(0, Math.min(SLIDES.length - 1, nextIndex));
    if (clamped > 0) ensureBooking();
    setIndex(clamped);
  }

  function next() {
    go(index + 1);
  }

  function back() {
    go(index - 1);
  }

  function restart() {
    startRestart(async () => {
      await resetSalesDemoBookings();
      bookedRef.current = false;
      setGuest({
        name: "Alex",
        email: "alex@traveller.demo",
        hostelName: "Garden Hostel",
        arrivalLabel: "",
        departureLabel: "",
      });
      setIndex(0);
    });
  }

  const ensureBookingRef = useRef(ensureBooking);
  ensureBookingRef.current = ensureBooking;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        setIndex((i) => {
          const nextI = Math.min(SLIDES.length - 1, i + 1);
          if (nextI > 0) ensureBookingRef.current();
          return nextI;
        });
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  const dates = formatRange(guest.arrivalLabel, guest.departureLabel);

  return (
    <div
      className={`pitch-show${isNarrow ? " pitch-show--mobile" : ""}`}
      aria-roledescription="carousel"
    >
      <header className="pitch-show__top">
        <Link href="/" className="pitch-show__brand" title="Exit demo">
          HostelHub
        </Link>
        <p className="pitch-show__arc">{slide.arc}</p>
        <p className="pitch-show__count" aria-live="polite">
          {index + 1} / {SLIDES.length}
        </p>
      </header>

      <div className="pitch-show__stage" key={slide.id}>
        <div className="pitch-show__copy animate-fade-rise">
          <p className="pitch-show__caption">{slide.caption}</p>
          <p className="pitch-show__line">{slide.line}</p>
        </div>

        <div
          className={`pitch-show__devices pitch-show__devices--${slide.layout} animate-fade-rise animate-delay-1`}
        >
          {isNarrow ? (
            <div className="pitch-coach" data-highlight={slide.highlight}>
              <div className="pitch-coach__veil" aria-hidden />
              <SlideDevices
                frame={slide.frame}
                layout={slide.layout}
                guest={guest}
                dates={dates}
                highlight={slide.highlight}
                framed={false}
                onAdvance={next}
                onInertTap={showPreviewToast}
              />
            </div>
          ) : (
            <SlideDevices
              frame={slide.frame}
              layout={slide.layout}
              guest={guest}
              dates={dates}
              highlight={slide.highlight}
              framed
              onAdvance={next}
              onInertTap={showPreviewToast}
            />
          )}
        </div>
      </div>

      {toast ? (
        <p className="pitch-show__toast" role="status">
          {toast}
        </p>
      ) : null}

      <footer className="pitch-show__nav">
        <div className="pitch-show__dots" role="tablist" aria-label="Slides">
          {SLIDES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Slide ${i + 1}: ${s.caption}`}
              className={`pitch-show__dot${i === index ? " pitch-show__dot--active" : ""}`}
              onClick={() => go(i)}
            />
          ))}
        </div>
        <div className="pitch-show__controls">
          <Link href="/" className="pitch-show__end">
            End demo
          </Link>
          <div className="pitch-show__controls-main">
            {!isFirst ? (
              <button type="button" className="pitch-show__btn" onClick={back}>
                Back
              </button>
            ) : (
              <span className="pitch-show__btn-spacer" />
            )}
            {!isLast ? (
              <button
                type="button"
                className="pitch-show__btn pitch-show__btn--next"
                onClick={next}
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                className="pitch-show__btn pitch-show__btn--next"
                onClick={restart}
                disabled={restarting}
              >
                {restarting ? "…" : "Replay"}
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

function PhoneShell({
  children,
  label,
  framed,
}: {
  children: ReactNode;
  label?: string;
  framed: boolean;
}) {
  if (!framed) {
    return (
      <div className="pitch-phone pitch-phone--bare">
        {label ? <p className="pitch-phone__label">{label}</p> : null}
        <div className="pitch-phone__screen pitch-phone__screen--bare">
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="pitch-phone">
      {label ? <p className="pitch-phone__label">{label}</p> : null}
      <div className="pitch-phone__device">
        <div className="pitch-phone__notch" aria-hidden />
        <div className="pitch-phone__screen">{children}</div>
        <div className="pitch-phone__home" aria-hidden />
      </div>
    </div>
  );
}

function GuestNav({
  active,
  onInertTap,
}: {
  active: "house" | "out" | "people" | "you";
  onInertTap: () => void;
}) {
  const items = [
    { id: "house" as const, label: "House" },
    { id: "out" as const, label: "Out" },
    { id: "people" as const, label: "People" },
    { id: "you" as const, label: "You" },
  ];
  return (
    <nav className="pitch-guest-nav" aria-label="Guest chapters">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`pitch-guest-nav__item${active === item.id ? " pitch-guest-nav__item--on" : ""}`}
          onClick={onInertTap}
        >
          {item.label}
        </button>
      ))}
    </nav>
  );
}

function SlideDevices({
  frame,
  layout,
  guest,
  dates,
  highlight,
  framed,
  onAdvance,
  onInertTap,
}: {
  frame: FrameId;
  layout: Slide["layout"];
  guest: GuestInfo;
  dates: string;
  highlight: HighlightId;
  framed: boolean;
  onAdvance: () => void;
  onInertTap: () => void;
}) {
  if (frame === "close") {
    return (
      <CoachSpot id="close-pair" active={highlight} className="pitch-coach__pair">
        <PhoneShell label="Guest" framed={framed}>
          <GuestHouseScreen guest={guest} onInertTap={onInertTap} compact />
        </PhoneShell>
        <PhoneShell label="Staff" framed={framed}>
          <StaffOpsScreen onInertTap={onInertTap} />
        </PhoneShell>
      </CoachSpot>
    );
  }

  if (frame === "admin-brand") {
    return (
      <>
        <PhoneShell label="Admin" framed={framed}>
          <BrandScreen
            guest={guest}
            highlight={highlight}
            onInertTap={onInertTap}
          />
        </PhoneShell>
        <PhoneShell label="Guest sees" framed={framed}>
          <div className="pitch-guest-screen pitch-guest-screen--branded">
            <p className="pitch-guest-screen__hostel">{guest.hostelName}</p>
            <p className="pitch-guest-screen__kicker">Your trip</p>
            <p className="pitch-guest-screen__h1">Welcome, {guest.name}</p>
            <p className="pitch-guest-screen__body">
              Your palette, modules, and house content — not a generic
              HostelHub shell.
            </p>
            <div className="pitch-guest-screen__swatches" aria-hidden>
              <span style={{ background: "#1f8a72" }} />
              <span style={{ background: "#0b2f36" }} />
              <span style={{ background: "#f0a202" }} />
            </div>
            <button
              type="button"
              className="pitch-guest-screen__cta"
              onClick={onInertTap}
            >
              Open house guide
            </button>
          </div>
        </PhoneShell>
      </>
    );
  }

  const staffLabel =
    frame.startsWith("admin") ||
    frame.startsWith("desk") ||
    frame === "arrivals-booking" ||
    frame === "checkout"
      ? "Staff"
      : undefined;

  return (
    <PhoneShell label={staffLabel} framed={framed}>
      <Screen
        frame={frame}
        guest={guest}
        dates={dates}
        highlight={highlight}
        onAdvance={onAdvance}
        onInertTap={onInertTap}
      />
    </PhoneShell>
  );
}

function Screen({
  frame,
  guest,
  dates,
  highlight,
  onAdvance,
  onInertTap,
}: {
  frame: FrameId;
  guest: GuestInfo;
  dates: string;
  highlight: HighlightId;
  onAdvance: () => void;
  onInertTap: () => void;
}) {
  switch (frame) {
    case "hook":
      return (
        <div className="pitch-guest-screen pitch-guest-screen--branded pitch-guest-screen--hook">
          <p className="pitch-guest-screen__hostel">{guest.hostelName}</p>
          <p className="pitch-guest-screen__kicker">Guest app</p>
          <p className="pitch-guest-screen__h1">
            Do you want everything for your hostel in one place?
          </p>
          <p className="pitch-guest-screen__body">
            Booking → check-in → guest experience → your desk
          </p>
          <CoachSpot id="hook-cta" active={highlight}>
            <button
              type="button"
              className="pitch-guest-screen__cta"
              onClick={onAdvance}
            >
              Enter stay
            </button>
          </CoachSpot>
        </div>
      );

    case "arrivals-booking":
      return (
        <div className="pitch-staff-screen">
          <p className="pitch-staff-screen__kicker">Staff · Arrivals</p>
          <p className="pitch-staff-screen__h1">Needs a bed</p>
          <CoachSpot id="arrivals-list" active={highlight}>
            <ul className="pitch-staff-screen__arrivals">
              {EXAMPLE_ARRIVALS.map((row) => (
                <li key={row.name}>
                  <button type="button" onClick={onInertTap}>
                    <span>
                      <strong className="pitch-staff-screen__guest">
                        {row.name}
                      </strong>
                      <span className="pitch-staff-screen__muted">
                        {row.channel} · {row.detail}
                      </span>
                    </span>
                    <span className="pitch-staff-screen__chip">Needs bed</span>
                  </button>
                </li>
              ))}
            </ul>
          </CoachSpot>
          <p className="pitch-staff-screen__note">
            Where your hostel sees bookings — not a guest notification.
          </p>
        </div>
      );

    case "hostel-email":
      return (
        <div className="pitch-guest-screen pitch-guest-screen--mail">
          <p className="pitch-guest-screen__kicker">Mail</p>
          <p className="pitch-guest-screen__mail-from">
            {guest.hostelName}
            <span>reservations@gardenhostel.demo</span>
          </p>
          <p className="pitch-guest-screen__h1">
            Thanks for booking with {guest.hostelName}!
          </p>
          <p className="pitch-guest-screen__body">
            {dates} · 6-bed mixed dorm
          </p>
          <p className="pitch-guest-screen__body">
            Open our guest app for address and check-in times. Your stay PIN is
            granted at reception when you arrive.
          </p>
          <CoachSpot id="email-cta" active={highlight}>
            <button
              type="button"
              className="pitch-guest-screen__cta"
              onClick={onAdvance}
            >
              Open our guest app
            </button>
          </CoachSpot>
        </div>
      );

    case "phone-trip":
      return (
        <div className="pitch-guest-screen pitch-guest-screen--branded">
          <p className="pitch-guest-screen__hostel">{guest.hostelName}</p>
          <p className="pitch-guest-screen__kicker">Your trip</p>
          <p className="pitch-guest-screen__h1">Welcome, {guest.name}</p>
          <div className="pitch-guest-screen__card">
            <p className="pitch-guest-screen__label">Where</p>
            <p>{guest.hostelName}</p>
            <p className="pitch-guest-screen__muted">Lavapiés, Madrid</p>
          </div>
          <div className="pitch-guest-screen__card">
            <p className="pitch-guest-screen__label">When</p>
            <p className="pitch-guest-screen__muted">{dates} · from 15:00</p>
          </div>
          <CoachSpot id="trip-lock" active={highlight}>
            <div className="pitch-guest-screen__locked">
              <p>Wi‑Fi · Doors · Out · People</p>
              <p className="pitch-guest-screen__muted">
                Unlocks when check-in grants your PIN
              </p>
            </div>
          </CoachSpot>
          <GuestNav active="house" onInertTap={onInertTap} />
        </div>
      );

    case "desk-pin":
      return (
        <div className="pitch-staff-screen">
          <p className="pitch-staff-screen__kicker">Staff · Check-in</p>
          <p className="pitch-staff-screen__h1">{guest.name}</p>
          <p className="pitch-staff-screen__muted">{BED_LABEL} · checked in</p>
          <CoachSpot id="pin-grant" active={highlight}>
            <div className="pitch-staff-screen__pin">
              <p>Stay PIN granted</p>
              <p className="pitch-staff-screen__pin-code">{DEMO_PIN}</p>
            </div>
          </CoachSpot>
          <button
            type="button"
            className="pitch-staff-screen__btn pitch-staff-screen__btn--ghost"
            onClick={onInertTap}
          >
            Copy PIN
          </button>
          <p className="pitch-staff-screen__note">
            Guest experience unlocks with this code.
          </p>
        </div>
      );

    case "guest-experience":
      return (
        <GuestHouseScreen
          guest={guest}
          highlight={highlight}
          onInertTap={onInertTap}
        />
      );

    case "checkout":
      return (
        <div className="pitch-staff-screen">
          <p className="pitch-staff-screen__kicker">Staff · Guests</p>
          <p className="pitch-staff-screen__h1">Checked out</p>
          <CoachSpot id="checkout-split" active={highlight}>
            <div className="pitch-staff-screen__split">
              <div>
                <p className="pitch-staff-screen__guest">{guest.name}</p>
                <p className="pitch-staff-screen__muted">{BED_LABEL}</p>
                <p className="pitch-staff-screen__revoked">
                  PIN {DEMO_PIN} · revoked
                </p>
              </div>
              <div className="pitch-staff-screen__next">
                <p className="pitch-staff-screen__label">Next arrival</p>
                <p className="pitch-staff-screen__guest">Sofia</p>
                <p className="pitch-staff-screen__muted">New PIN {NEXT_PIN}</p>
              </div>
            </div>
          </CoachSpot>
          <button
            type="button"
            className="pitch-staff-screen__btn"
            onClick={onInertTap}
          >
            Free bed
          </button>
        </div>
      );

    case "admin-ops":
      return (
        <StaffOpsScreen highlight={highlight} onInertTap={onInertTap} />
      );

    case "admin-events":
      return (
        <div className="pitch-staff-screen">
          <p className="pitch-staff-screen__kicker">Staff · Events</p>
          <p className="pitch-staff-screen__h1">August</p>
          <CoachSpot id="events-cal" active={highlight}>
            <div className="pitch-staff-screen__cal">
              {["M", "T", "W", "T", "F", "S", "S"].map((d) => (
                <span key={d} className="pitch-staff-screen__cal-h">
                  {d}
                </span>
              ))}
              {Array.from({ length: 14 }, (_, i) => {
                const day = i + 1;
                const lit = day === 3 || day === 7;
                return (
                  <button
                    key={day}
                    type="button"
                    className={`pitch-staff-screen__cal-d${lit ? " pitch-staff-screen__cal-d--on" : ""}`}
                    onClick={onInertTap}
                  >
                    {day}
                    {day === 3 ? <em>Paella</em> : null}
                    {day === 7 ? <em>Quiz</em> : null}
                  </button>
                );
              })}
            </div>
          </CoachSpot>
          <p className="pitch-staff-screen__note">
            Published events appear on guest Out.
          </p>
        </div>
      );

    case "admin-settings":
      return (
        <div className="pitch-staff-screen">
          <p className="pitch-staff-screen__kicker">Admin · Settings</p>
          <p className="pitch-staff-screen__h1">You control the house</p>
          <CoachSpot id="settings-list" active={highlight}>
            <div className="pitch-staff-screen__settings">
              <button type="button" onClick={onInertTap}>
                <span className="pitch-staff-screen__label">Modules</span>
                <span>Handover · Faults · Turns · Requests</span>
              </button>
              <button type="button" onClick={onInertTap}>
                <span className="pitch-staff-screen__label">Roles</span>
                <span>Owner · Reception · Housekeeping</span>
              </button>
              <button type="button" onClick={onInertTap}>
                <span className="pitch-staff-screen__label">Plan</span>
                <span>Pro — full ops + branding</span>
              </button>
            </div>
          </CoachSpot>
        </div>
      );

    default:
      return null;
  }
}

function GuestHouseScreen({
  guest,
  onInertTap,
  compact,
  highlight,
}: {
  guest: GuestInfo;
  onInertTap: () => void;
  compact?: boolean;
  highlight?: HighlightId;
}) {
  const grid = (
    <div className="pitch-guest-screen__grid">
      <button
        type="button"
        className="pitch-guest-screen__tile"
        onClick={onInertTap}
      >
        <span className="pitch-guest-screen__label">Wi‑Fi</span>
        <strong>GardenGuest</strong>
        <span className="pitch-guest-screen__muted">Tap to copy</span>
      </button>
      <button
        type="button"
        className="pitch-guest-screen__tile"
        onClick={onInertTap}
      >
        <span className="pitch-guest-screen__label">Rules</span>
        <strong>Quiet 23:00</strong>
        <span className="pitch-guest-screen__muted">House guide</span>
      </button>
      <button
        type="button"
        className="pitch-guest-screen__tile pitch-guest-screen__tile--map"
        onClick={onInertTap}
      >
        <span className="pitch-guest-screen__label">Out</span>
        <strong>Map · events</strong>
        <span className="pitch-guest-screen__muted">Paella 20:00</span>
      </button>
      <button
        type="button"
        className="pitch-guest-screen__tile"
        onClick={onInertTap}
      >
        <span className="pitch-guest-screen__label">People</span>
        <strong>3 hanging out</strong>
        <span className="pitch-guest-screen__muted">Room private</span>
      </button>
      {!compact ? (
        <button
          type="button"
          className="pitch-guest-screen__tile pitch-guest-screen__tile--wide"
          onClick={onInertTap}
        >
          <span className="pitch-guest-screen__label">Rewards</span>
          <div className="pitch-guest-screen__wheel" aria-hidden>
            <span />
            <span />
            <span />
            <span />
          </div>
          <strong>Spin the house wheel</strong>
        </button>
      ) : null}
    </div>
  );

  return (
    <div className="pitch-guest-screen pitch-guest-screen--branded">
      <p className="pitch-guest-screen__hostel">{guest.hostelName}</p>
      <p className="pitch-guest-screen__kicker">House</p>
      <p className="pitch-guest-screen__h1">You’re in</p>
      {highlight ? (
        <CoachSpot id="house-grid" active={highlight}>
          {grid}
        </CoachSpot>
      ) : (
        grid
      )}
      <GuestNav active="house" onInertTap={onInertTap} />
    </div>
  );
}

function StaffOpsScreen({
  onInertTap,
  highlight,
}: {
  onInertTap: () => void;
  highlight?: HighlightId;
}) {
  const list = (
    <ul className="pitch-staff-screen__list">
      {[
        ["Handover", "2 notes"],
        ["Faults", "1 open"],
        ["Bed turns", "3 due"],
        ["Requests", "1 pending"],
      ].map(([label, count]) => (
        <li key={label}>
          <button type="button" onClick={onInertTap}>
            <span>{label}</span>
            <strong>{count}</strong>
          </button>
        </li>
      ))}
    </ul>
  );

  return (
    <div className="pitch-staff-screen">
      <p className="pitch-staff-screen__kicker">Staff · House</p>
      <p className="pitch-staff-screen__h1">On the floor</p>
      {highlight ? (
        <CoachSpot id="ops-list" active={highlight}>
          {list}
        </CoachSpot>
      ) : (
        list
      )}
    </div>
  );
}

function BrandScreen({
  guest,
  onInertTap,
  highlight,
}: {
  guest: GuestInfo;
  onInertTap: () => void;
  highlight: HighlightId;
}) {
  return (
    <div className="pitch-staff-screen">
      <p className="pitch-staff-screen__kicker">Admin · Appearance</p>
      <p className="pitch-staff-screen__h1">Garden colours</p>
      <p className="pitch-staff-screen__body">
        Guests open <strong>{guest.hostelName}</strong> — your palette, your
        modules, your events.
      </p>
      <CoachSpot id="brand-swatches" active={highlight}>
        <div className="pitch-staff-screen__swatches" aria-hidden>
          <span style={{ background: "#1f8a72" }} />
          <span style={{ background: "#0b2f36" }} />
          <span style={{ background: "#f0a202" }} />
          <span style={{ background: "#dfe6e8" }} />
        </div>
      </CoachSpot>
      <button
        type="button"
        className="pitch-staff-screen__btn"
        onClick={onInertTap}
      >
        Save branding
      </button>
    </div>
  );
}
