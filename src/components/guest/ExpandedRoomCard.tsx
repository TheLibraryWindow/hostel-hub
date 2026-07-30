"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  StayFloatField,
  type StayBubbleId,
  type StayOrbitData,
} from "@/components/guest/StayOrbit";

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

const SECTION_IDS: Record<StayBubbleId, string> = {
  doors: "stay-doors",
  bed: "stay-bed",
  checkout: "stay-checkout",
  reception: "stay-reception",
  house: "stay-house",
  wifi: "stay-wifi",
  daily: "stay-daily",
  map: "stay-map",
  emergency: "stay-emergency",
};

function Section({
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
        <span className="stay-room-section__chevron" aria-hidden>
          {expanded ? "−" : "+"}
        </span>
      </button>
      <div
        id={`${id}-body`}
        className="stay-room-section__body"
        hidden={!expanded}
      >
        {children}
      </div>
    </section>
  );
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
    <div className="flex items-start justify-between gap-3 border-b border-white/10 py-2.5 first:pt-0 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className={`type-caption ${inverse ? "text-text-inverse/55" : ""}`}>
          {label}
        </p>
        <p
          className={`mt-0.5 type-body-sm font-medium break-words ${
            inverse ? "text-text-inverse" : "text-text-primary"
          }`}
        >
          {value}
        </p>
      </div>
      {copyValue ? <CopyButton value={copyValue} /> : null}
    </div>
  );
}

/** Scrollable rich room card with floating progressive bubbles overlaid. */
export function ExpandedRoomCard({ data }: { data: StayOrbitData }) {
  const [openIds, setOpenIds] = useState<Set<StayBubbleId>>(() => new Set());
  const prevOpenIdsRef = useRef(openIds);

  const toggleSection = useCallback((id: StayBubbleId) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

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
    const el = document.getElementById(SECTION_IDS[newlyOpened]);
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.requestAnimationFrame(() => {
      el.scrollIntoView({
        behavior: reduce ? "auto" : "smooth",
        block: "nearest",
      });
    });
  }, [openIds]);

  return (
    <div className="stay-stage">
      <article
        aria-label="Digital room card"
        className="stay-room-card overflow-hidden rounded-[var(--radius-xl)] bg-surface-inverse text-text-inverse shadow-lift"
      >
        <div className="px-5 pt-5 pb-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="type-label text-accent-peach/90">Room card</p>
              <h2 className="mt-1.5 font-[family-name:var(--font-fraunces)] text-2xl tracking-tight text-text-inverse">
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
          <Section
            id="stay-doors"
            bubbleId="doors"
            title="Doors & keys"
            expanded={openIds.has("doors")}
            onToggle={toggleSection}
          >
            <p className="mb-2 type-body-sm text-text-inverse/80">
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
            <p className="mt-2 type-caption text-text-inverse/55">{data.entryNotes}</p>
          </Section>

          <Section
            id="stay-bed"
            bubbleId="bed"
            title="Your bed"
            expanded={openIds.has("bed")}
            onToggle={toggleSection}
          >
            {data.roomHidden ? (
              <p className="type-body-sm text-text-inverse/80">
                Hidden by the hostel — ask reception.
              </p>
            ) : (
              <>
                <Row label="Room" value={data.roomLabel ?? "—"} />
                <Row label="Bed" value={data.bedLabel ?? "—"} />
              </>
            )}
          </Section>

          <Section
            id="stay-checkout"
            bubbleId="checkout"
            title="Check-out"
            expanded={openIds.has("checkout")}
            onToggle={toggleSection}
          >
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
          </Section>

          <Section
            id="stay-wifi"
            bubbleId="wifi"
            title="Wi-Fi"
            expanded={openIds.has("wifi")}
            onToggle={toggleSection}
          >
            <Row label="Network" value={data.wifiNetwork} copyValue={data.wifiNetwork} />
            <Row
              label="Password"
              value={data.wifiPassword}
              copyValue={data.wifiPassword}
            />
          </Section>

          <Section
            id="stay-reception"
            bubbleId="reception"
            title="Reception"
            expanded={openIds.has("reception")}
            onToggle={toggleSection}
          >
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
          </Section>

          <Section
            id="stay-house"
            bubbleId="house"
            title="House rules"
            expanded={openIds.has("house")}
            onToggle={toggleSection}
          >
            <ul className="space-y-2">
              {data.houseRules.map((rule) => (
                <li key={rule} className="type-body-sm text-text-inverse/80">
                  {rule}
                </li>
              ))}
            </ul>
            <p className="mt-3 type-caption text-text-inverse/55">
              {data.accessibilityInfo}
            </p>
          </Section>

          <Section
            id="stay-daily"
            bubbleId="daily"
            title="Daily rhythm"
            expanded={openIds.has("daily")}
            onToggle={toggleSection}
          >
            <Row label="Breakfast" value={data.breakfastInfo} />
            <Row label="Kitchen" value={data.kitchenHours} />
            <Row label="Laundry" value={data.laundryInfo} />
            <Row label="Luggage" value={data.luggageStorage} />
            <Row label="Quiet hours" value={data.quietHours} />
          </Section>

          <Section
            id="stay-map"
            bubbleId="map"
            title="Finding us"
            expanded={openIds.has("map")}
            onToggle={toggleSection}
          >
            <Row label="Address" value={data.address} copyValue={data.address} />
            <a
              href={data.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex rounded-full bg-surface-elevated px-4 py-2.5 type-body-sm font-medium text-text-primary"
            >
              Open map
            </a>
          </Section>

          <Section
            id="stay-emergency"
            bubbleId="emergency"
            title="Emergency"
            tone="alert"
            expanded={openIds.has("emergency")}
            onToggle={toggleSection}
          >
            <Row
              label="Contact"
              value={data.emergencyContact}
              copyValue={data.emergencyContact}
              inverse={false}
            />
            <p className="mt-2 type-body-sm text-text-secondary">
              {data.evacuationGuidance}
            </p>
          </Section>
        </div>

        <div className="border-t border-white/10 bg-black/20 px-5 py-3">
          <p className="type-caption text-text-inverse/65">
            <span className="font-medium text-text-inverse">{data.hostelName}</span>
            {" · "}
            Tap a bubble to open that section
          </p>
        </div>
      </article>

      <StayFloatField openIds={openIds} onToggle={toggleSection} />
    </div>
  );
}
