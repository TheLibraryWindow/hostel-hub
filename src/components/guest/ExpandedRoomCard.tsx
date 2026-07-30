"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  StayFloatField,
  STAY_SECTION_IDS,
  type StayBubbleId,
  type StayOrbitData,
} from "@/components/guest/StayOrbit";
import { recordBubbleOpen } from "@/data/demo/badge-store";

const SECTION_TITLES: Record<StayBubbleId, string> = {
  doors: "Doors & keys",
  bed: "Your bed",
  checkout: "Exit",
  wifi: "Wi-Fi",
  reception: "Reception",
  house: "House rules",
  daily: "Daily rhythm",
  map: "Finding us",
  emergency: "Emergency",
};

function entryLabel(method: StayOrbitData["entryMethod"]): string {
  switch (method) {
    case "door-code":
      return "Door codes";
    case "swipe-key":
      return "Swipe key";
    case "physical-key":
      return "Physical key";
    case "reception":
      return "Collect at reception";
  }
}

function Row({
  label,
  value,
  copyValue,
  inverse = true,
}: {
  label: string;
  value: string;
  copyValue?: string;
  inverse?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-current/10 py-2.5 first:pt-0 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className={`type-caption ${inverse ? "opacity-55" : "text-text-muted"}`}>
          {label}
        </p>
        <p
          className={`mt-0.5 type-body-sm font-medium break-words ${
            inverse ? "" : "text-text-primary"
          }`}
        >
          {value}
        </p>
      </div>
      {copyValue ? <CopyButton value={copyValue} /> : null}
    </div>
  );
}

function SectionSlot({
  id,
  bubbleId,
  title,
  children,
  tone = "dark",
  expanded,
  onToggle,
}: {
  id: string;
  bubbleId: StayBubbleId;
  title: string;
  children: ReactNode;
  tone?: "dark" | "alert";
  expanded: boolean;
  onToggle: (id: StayBubbleId) => void;
}) {
  const toneClass =
    tone === "alert"
      ? "bg-error-soft text-text-primary"
      : "bg-black/25 text-text-inverse";

  return (
    <section
      id={id}
      className={`stay-room-section scroll-mt-4 rounded-[1.25rem] ${toneClass} ${
        expanded ? "stay-room-section--open" : "stay-room-section--closed"
      }`}
    >
      <button
        type="button"
        className="stay-room-section__toggle"
        aria-expanded={expanded}
        aria-controls={`${id}-body`}
        onClick={() => onToggle(bubbleId)}
      >
        <h3 className="type-label opacity-80">{title}</h3>
        <span
          className="stay-room-section__chevron"
          data-stay-chevron={bubbleId}
          aria-hidden
        >
          {expanded ? "−" : "+"}
        </span>
      </button>
      {/* Phone: expands inline. Desktop: hidden — content lives in the detail dock. */}
      <div
        id={`${id}-body`}
        className="stay-room-section__body stay-room-section__body--inline"
        hidden={!expanded}
      >
        {children}
      </div>
    </section>
  );
}

function isWideAppShell(): boolean {
  const shell = document.querySelector(".demo-app-shell");
  return (shell?.clientWidth ?? window.innerWidth) >= 900;
}

function sectionBodies(data: StayOrbitData): Record<StayBubbleId, ReactNode> {
  return {
    doors: (
      <>
        <p className="mb-2 type-body-sm opacity-80">
          {entryLabel(data.entryMethod)} · {data.keyInstructions}
        </p>
        {data.buildingDoorCode ? (
          <Row
            label="Building door"
            value={data.buildingDoorCode}
            copyValue={data.buildingDoorCode}
          />
        ) : null}
        {data.roomDoorCode ? (
          <Row
            label="Room / dorm"
            value={data.roomDoorCode}
            copyValue={data.roomDoorCode}
          />
        ) : null}
        <p className="mt-2 type-caption opacity-55">{data.entryNotes}</p>
      </>
    ),
    bed: data.roomHidden ? (
      <p className="type-body-sm opacity-80">
        Hidden by the hostel — ask reception.
      </p>
    ) : (
      <>
        <Row label="Room" value={data.roomLabel ?? "—"} />
        <Row label="Bed" value={data.bedLabel ?? "—"} />
      </>
    ),
    checkout: (
      <>
        <Row label="Check-in" value={data.checkInLabel} />
        <Row
          label="Check-out"
          value={`${data.checkOutLabel} · ${data.checkoutTime}`}
        />
        <Row
          label="Nights left"
          value={
            data.nightsRemaining === 0 ? "Today" : `${data.nightsRemaining}`
          }
        />
      </>
    ),
    wifi: (
      <>
        <Row label="Network" value={data.wifiNetwork} copyValue={data.wifiNetwork} />
        <Row
          label="Password"
          value={data.wifiPassword}
          copyValue={data.wifiPassword}
        />
      </>
    ),
    reception: (
      <>
        <Row label="Hours" value={data.receptionHours} />
        <Row
          label="Phone"
          value={data.receptionPhone}
          copyValue={data.receptionPhone}
        />
        <a
          href={`tel:${data.receptionPhone.replace(/\s/g, "")}`}
          className="mt-3 inline-flex rounded-full bg-accent-primary px-4 py-2.5 type-body-sm font-medium text-text-on-accent"
        >
          Call reception
        </a>
      </>
    ),
    house: (
      <>
        <ul className="space-y-2">
          {data.houseRules.map((rule) => (
            <li key={rule} className="type-body-sm opacity-80">
              {rule}
            </li>
          ))}
        </ul>
        <p className="mt-3 type-caption opacity-55">{data.accessibilityInfo}</p>
      </>
    ),
    daily: (
      <>
        <Row label="Breakfast" value={data.breakfastInfo} />
        <Row label="Kitchen" value={data.kitchenHours} />
        <Row label="Laundry" value={data.laundryInfo} />
        <Row label="Luggage" value={data.luggageStorage} />
        <Row label="Quiet hours" value={data.quietHours} />
      </>
    ),
    map: (
      <>
        <Row label="Address" value={data.address} copyValue={data.address} />
        <a
          href={data.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex rounded-full bg-surface-elevated px-4 py-2.5 type-body-sm font-medium text-text-primary"
        >
          Open map
        </a>
      </>
    ),
    emergency: (
      <>
        <Row
          label="Contact"
          value={data.emergencyContact}
          copyValue={data.emergencyContact}
          inverse={false}
        />
        <p className="mt-2 type-body-sm text-text-secondary">
          {data.evacuationGuidance}
        </p>
      </>
    ),
  };
}

/**
 * Phone: accordion room card + overlay bubbles.
 * Desktop: spatial stage (bubbles/slots) + detail dock for open content.
 */
export function ExpandedRoomCard({
  data,
  stayId,
}: {
  data: StayOrbitData;
  stayId: string;
}) {
  const [openIds, setOpenIds] = useState<Set<StayBubbleId>>(() => new Set());
  const [focusId, setFocusId] = useState<StayBubbleId | null>(null);
  const prevOpenIdsRef = useRef(openIds);
  const bodies = useMemo(() => sectionBodies(data), [data]);

  const openSection = useCallback((id: StayBubbleId) => {
    setOpenIds((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    setFocusId(id);
  }, []);

  const closeSection = useCallback((id: StayBubbleId) => {
    setOpenIds((prev) => {
      if (!prev.has(id)) return prev;
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
    setFocusId((prev) => {
      if (prev !== id) return prev;
      return null;
    });
  }, []);

  const toggleSection = useCallback((id: StayBubbleId) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        setFocusId((f) => (f === id ? null : f));
      } else {
        next.add(id);
        setFocusId(id);
      }
      return next;
    });
  }, []);

  const onBadgeEarn = useCallback(
    (id: StayBubbleId) => {
      recordBubbleOpen(stayId, id);
    },
    [stayId],
  );

  // After close, focus another still-open section if any
  useEffect(() => {
    if (focusId && openIds.has(focusId)) return;
    const first = openIds.values().next().value as StayBubbleId | undefined;
    setFocusId(first ?? null);
  }, [openIds, focusId]);

  useEffect(() => {
    const prev = prevOpenIdsRef.current;
    prevOpenIdsRef.current = openIds;
    let newlyOpened: StayBubbleId | null = null;
    for (const id of openIds) {
      if (!prev.has(id)) {
        newlyOpened = id;
        break;
      }
    }
    if (!newlyOpened) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => {
      if (isWideAppShell()) {
        document.getElementById("stay-detail-dock")?.scrollIntoView({
          behavior: reduce ? "auto" : "smooth",
          block: "nearest",
        });
        return;
      }
      const el = document.getElementById(STAY_SECTION_IDS[newlyOpened]);
      el?.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "nearest",
      });
    });
  }, [openIds]);

  const dockId = focusId && openIds.has(focusId) ? focusId : null;

  return (
    <div className="stay-workspace">
      <div className="stay-stage">
        <article
          aria-label="Digital room card"
          className="stay-room-card overflow-hidden rounded-[var(--radius-xl)] bg-surface-inverse text-text-inverse shadow-lift"
        >
          <div className="px-5 pt-5 pb-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="type-label text-accent-peach/90">Room stage</p>
                <h2 className="mt-1.5 font-[family-name:var(--font-syne)] text-2xl tracking-tight text-text-inverse">
                  {data.hostelName}
                </h2>
                <p className="mt-1 type-body-sm text-text-inverse/70">
                  {data.neighbourhood}, {data.city}
                </p>
              </div>
              <StatusChip tone="success">Guest</StatusChip>
            </div>

            <div className="mt-5 flex items-end justify-between gap-3">
              <p className="type-section text-text-inverse">Your stay</p>
              <p className="type-caption text-right text-text-inverse/60">
                Out {data.checkOutLabel}
                <br />
                {data.checkoutTime}
              </p>
            </div>
          </div>

          <div className="space-y-3 px-4 pb-5">
            <SectionSlot
              id="stay-doors"
              bubbleId="doors"
              title={SECTION_TITLES.doors}
              expanded={openIds.has("doors")}
              onToggle={toggleSection}
            >
              {bodies.doors}
            </SectionSlot>
            <SectionSlot
              id="stay-bed"
              bubbleId="bed"
              title={SECTION_TITLES.bed}
              expanded={openIds.has("bed")}
              onToggle={toggleSection}
            >
              {bodies.bed}
            </SectionSlot>
            <SectionSlot
              id="stay-checkout"
              bubbleId="checkout"
              title={SECTION_TITLES.checkout}
              expanded={openIds.has("checkout")}
              onToggle={toggleSection}
            >
              {bodies.checkout}
            </SectionSlot>
            <SectionSlot
              id="stay-wifi"
              bubbleId="wifi"
              title={SECTION_TITLES.wifi}
              expanded={openIds.has("wifi")}
              onToggle={toggleSection}
            >
              {bodies.wifi}
            </SectionSlot>
            <SectionSlot
              id="stay-reception"
              bubbleId="reception"
              title={SECTION_TITLES.reception}
              expanded={openIds.has("reception")}
              onToggle={toggleSection}
            >
              {bodies.reception}
            </SectionSlot>
            <SectionSlot
              id="stay-house"
              bubbleId="house"
              title={SECTION_TITLES.house}
              expanded={openIds.has("house")}
              onToggle={toggleSection}
            >
              {bodies.house}
            </SectionSlot>
            <SectionSlot
              id="stay-daily"
              bubbleId="daily"
              title={SECTION_TITLES.daily}
              expanded={openIds.has("daily")}
              onToggle={toggleSection}
            >
              {bodies.daily}
            </SectionSlot>
            <SectionSlot
              id="stay-map"
              bubbleId="map"
              title={SECTION_TITLES.map}
              expanded={openIds.has("map")}
              onToggle={toggleSection}
            >
              {bodies.map}
            </SectionSlot>
            <SectionSlot
              id="stay-emergency"
              bubbleId="emergency"
              title={SECTION_TITLES.emergency}
              tone="alert"
              expanded={openIds.has("emergency")}
              onToggle={toggleSection}
            >
              {bodies.emergency}
            </SectionSlot>
          </div>

          <div className="border-t border-white/10 bg-black/20 px-5 py-3">
            <p className="type-caption text-text-inverse/65">
              <span className="font-medium text-text-inverse">{data.hostelName}</span>
              {" · "}
              Tap to release · drag back to close
            </p>
          </div>
        </article>

        <StayFloatField
          openIds={openIds}
          onOpen={openSection}
          onClose={closeSection}
          stayId={stayId}
          onBadgeEarn={onBadgeEarn}
        />
      </div>

      <aside
        id="stay-detail-dock"
        className="stay-dock"
        aria-label="Stay detail"
      >
        {dockId ? (
          <div
            className={`stay-dock__panel${dockId === "emergency" ? " stay-dock__panel--alert" : ""}`}
          >
            <div className="stay-dock__head">
              <div>
                <p className="type-label text-text-muted">Open on stage</p>
                <h3 className="mt-1 type-card">{SECTION_TITLES[dockId]}</h3>
              </div>
              <button
                type="button"
                className="stay-dock__close"
                onClick={() => closeSection(dockId)}
              >
                Close
              </button>
            </div>
            <div className="stay-dock__body">{bodies[dockId]}</div>
            <p className="stay-dock__hint type-caption text-text-muted">
              Drag the bubble back to its slot to close, or use Close.
            </p>
          </div>
        ) : (
          <div className="stay-dock__empty">
            <p className="type-label text-text-muted">Detail dock</p>
            <p className="mt-2 type-body-sm text-text-secondary">
              Release a bubble on the stage — its stay info opens here instead of
              stretching the card.
            </p>
          </div>
        )}
      </aside>
    </div>
  );
}
