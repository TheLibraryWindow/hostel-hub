"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  HOUSE_GUIDE_SECTIONS,
  type HouseGuideSectionId,
  type HouseStayData,
} from "@/components/guest/stay-types";
import {
  recordStamp,
  type StayBubbleId,
} from "@/data/demo/badge-store";

function entryLabel(method: HouseStayData["entryMethod"]): string {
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

function GlanceRow({
  label,
  value,
  copyValue,
  mono = false,
}: {
  label: string;
  value: string;
  copyValue?: string;
  mono?: boolean;
}) {
  return (
    <div className="house-glance__row">
      <div className="min-w-0">
        <p className="house-glance__label">{label}</p>
        <p className={`house-glance__value${mono ? " house-glance__value--mono" : ""}`}>
          {value}
        </p>
      </div>
      {copyValue ? <CopyButton value={copyValue} label="Copy" /> : null}
    </div>
  );
}

function Fact({
  label,
  value,
  copyValue,
  mono = false,
}: {
  label: string;
  value: string;
  copyValue?: string;
  mono?: boolean;
}) {
  return (
    <div className="house-fact">
      <dt className="house-fact__label">{label}</dt>
      <dd className="house-fact__value">
        <span className={mono ? "house-mono" : undefined}>{value}</span>
        {copyValue ? <CopyButton value={copyValue} /> : null}
      </dd>
    </div>
  );
}

function GuideSection({
  id,
  title,
  tone,
  summary,
  children,
  defaultOpen = false,
  onVisit,
}: {
  id: HouseGuideSectionId;
  title: string;
  tone: string;
  summary: ReactNode;
  children?: ReactNode;
  defaultOpen?: boolean;
  onVisit: (id: HouseGuideSectionId) => void;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const ref = useRef<HTMLElement>(null);
  const visited = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting && !visited.current) {
          visited.current = true;
          onVisit(id);
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [id, onVisit]);

  const hasDepth = Boolean(children);

  return (
    <section
      ref={ref}
      id={`house-${id}`}
      className={`house-guide__section house-guide__section--${tone}`}
      aria-labelledby={`house-${id}-title`}
    >
      <div className="house-guide__section-head">
        <h3 id={`house-${id}-title`} className="house-guide__section-title">
          {title}
        </h3>
      </div>
      <div className="house-guide__summary">{summary}</div>
      {hasDepth ? (
        <>
          <button
            type="button"
            className="house-guide__more"
            aria-expanded={open}
            aria-controls={`house-${id}-depth`}
            onClick={() => {
              setOpen((v) => !v);
              onVisit(id);
            }}
          >
            {open ? "Show less" : "More detail"}
          </button>
          {open ? (
            <div id={`house-${id}-depth`} className="house-guide__depth">
              {children}
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

const SECTION_STAMPS: Record<HouseGuideSectionId, StayBubbleId[]> = {
  arrival: ["reception"],
  room: ["bed"],
  "house-life": ["daily", "house"],
  safety: ["emergency"],
  around: ["map"],
};

/**
 * Readable House reference — glance essentials always visible, then grouped sections.
 */
export function HouseGuide({
  data,
  stayId,
}: {
  data: HouseStayData;
  stayId: string;
}) {
  const stampedGlance = useRef(false);

  useEffect(() => {
    if (stampedGlance.current) return;
    stampedGlance.current = true;
    for (const id of ["wifi", "doors", "checkout"] as StayBubbleId[]) {
      recordStamp(stayId, id);
    }
  }, [stayId]);

  const onVisit = useCallback(
    (sectionId: HouseGuideSectionId) => {
      for (const stamp of SECTION_STAMPS[sectionId]) {
        recordStamp(stayId, stamp);
      }
    },
    [stayId],
  );

  const nightsLabel =
    data.nightsRemaining === 0
      ? "Leaving today"
      : `${data.nightsRemaining} night${data.nightsRemaining === 1 ? "" : "s"} left`;

  return (
    <div className="stay-workspace">
      <div className="stay-stage">
        <article className="house-guide" aria-label="Stay reference">
          <header className="house-guide__header">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="type-label text-text-muted">Stay reference</p>
                <h2 className="house-guide__hostel">{data.hostelName}</h2>
                <p className="mt-1 type-body-sm text-text-secondary">
                  {data.neighbourhood}, {data.city}
                </p>
              </div>
              <StatusChip tone="success">Guest</StatusChip>
            </div>
          </header>

          {/* Glance layer — zero taps */}
          <div
            id="house-glance-anchor"
            className="house-glance"
            aria-label="Essentials at a glance"
          >
            <p className="house-glance__kicker">At a glance</p>
            <GlanceRow
              label="Wi-Fi"
              value={data.wifiNetwork}
              copyValue={data.wifiNetwork}
              mono
            />
            <GlanceRow
              label="Password"
              value={data.wifiPassword}
              copyValue={data.wifiPassword}
              mono
            />
            {data.buildingDoorCode ? (
              <GlanceRow
                label="Building door"
                value={data.buildingDoorCode}
                copyValue={data.buildingDoorCode}
                mono
              />
            ) : null}
            {data.roomDoorCode ? (
              <GlanceRow
                label="Room / dorm"
                value={data.roomDoorCode}
                copyValue={data.roomDoorCode}
                mono
              />
            ) : (
              <GlanceRow label="Entry" value={entryLabel(data.entryMethod)} />
            )}
            <GlanceRow
              label="Exit"
              value={`${data.checkOutLabel} · ${data.checkoutTime}`}
            />
            <p className="house-glance__meta">{nightsLabel}</p>
          </div>

          <nav className="house-guide__toc" aria-label="On this page">
            {HOUSE_GUIDE_SECTIONS.map((s) => (
              <a key={s.id} href={`#house-${s.id}`} className="house-guide__toc-link">
                {s.label}
              </a>
            ))}
          </nav>

          <div className="house-guide__body">
            <GuideSection
              id="arrival"
              title="Arrival & access"
              tone="signal"
              onVisit={onVisit}
              summary={
                <dl className="house-facts">
                  <Fact label="How in" value={entryLabel(data.entryMethod)} />
                  <Fact label="Reception" value={data.receptionHours} />
                  <Fact
                    label="Desk phone"
                    value={data.receptionPhone}
                    copyValue={data.receptionPhone}
                  />
                </dl>
              }
            >
              <p className="type-body-sm text-text-secondary leading-relaxed">
                {data.keyInstructions}
              </p>
              {data.entryNotes ? (
                <p className="mt-3 type-body-sm text-text-secondary leading-relaxed">
                  {data.entryNotes}
                </p>
              ) : null}
              <a
                href={`tel:${data.receptionPhone.replace(/\s/g, "")}`}
                className="mt-4 inline-flex rounded-full bg-accent-primary px-4 py-2.5 type-body-sm font-medium text-text-on-accent"
              >
                Call reception
              </a>
            </GuideSection>

            <GuideSection
              id="room"
              title="Your room & bed"
              tone="aqua"
              onVisit={onVisit}
              summary={
                data.roomHidden ? (
                  <p className="type-body-sm text-text-secondary">
                    Hidden by the hostel — ask reception.
                  </p>
                ) : (
                  <dl className="house-facts">
                    <Fact label="Room" value={data.roomLabel ?? "—"} />
                    <Fact label="Bed" value={data.bedLabel ?? "—"} />
                    <Fact label="Check-in" value={data.checkInLabel} />
                  </dl>
                )
              }
            />

            <GuideSection
              id="house-life"
              title="House life"
              tone="jade"
              onVisit={onVisit}
              summary={
                <dl className="house-facts">
                  <Fact label="Breakfast" value={data.breakfastInfo} />
                  <Fact label="Kitchen" value={data.kitchenHours} />
                  <Fact label="Laundry" value={data.laundryInfo} />
                  <Fact label="Quiet hours" value={data.quietHours} />
                </dl>
              }
            >
              <p className="type-label text-text-muted mb-2">House rules</p>
              <ul className="house-guide__rules">
                {data.houseRules.map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
              {data.luggageStorage ? (
                <p className="mt-3 type-body-sm text-text-secondary">
                  Luggage: {data.luggageStorage}
                </p>
              ) : null}
              {data.accessibilityInfo ? (
                <p className="mt-2 type-caption text-text-muted">
                  {data.accessibilityInfo}
                </p>
              ) : null}
            </GuideSection>

            <GuideSection
              id="safety"
              title="Help & safety"
              tone="alert"
              onVisit={onVisit}
              summary={
                <dl className="house-facts">
                  <Fact
                    label="Reception"
                    value={data.receptionPhone}
                    copyValue={data.receptionPhone}
                  />
                  <Fact
                    label="Emergency"
                    value={data.emergencyContact}
                    copyValue={data.emergencyContact}
                  />
                </dl>
              }
            >
              <p className="type-body-sm text-text-secondary leading-relaxed">
                {data.evacuationGuidance}
              </p>
            </GuideSection>

            <GuideSection
              id="around"
              title="Getting around"
              tone="amber"
              onVisit={onVisit}
              summary={
                <dl className="house-facts">
                  <Fact
                    label="Address"
                    value={data.address}
                    copyValue={data.address}
                  />
                </dl>
              }
            >
              <div className="flex flex-wrap gap-2">
                <a
                  href={data.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-full bg-accent-primary px-4 py-2.5 type-body-sm font-medium text-text-on-accent"
                >
                  Open map
                </a>
                <Link
                  href="/guest/out"
                  className="inline-flex rounded-full border border-border bg-surface-elevated px-4 py-2.5 type-body-sm font-medium text-text-primary"
                >
                  Explore Out →
                </Link>
              </div>
            </GuideSection>
          </div>
        </article>
      </div>

      <aside className="stay-dock house-guide-dock" aria-label="Section jump">
        <div className="stay-dock__empty">
          <p className="type-label text-text-muted">On this page</p>
          <nav className="mt-4 flex flex-col gap-2" aria-label="House sections">
            <a href="#house-glance-anchor" className="house-guide__dock-link">
              At a glance
            </a>
            {HOUSE_GUIDE_SECTIONS.map((s) => (
              <a
                key={s.id}
                href={`#house-${s.id}`}
                className="house-guide__dock-link"
              >
                {s.label}
              </a>
            ))}
          </nav>
          <p className="mt-6 type-caption text-text-muted">
            Essentials stay visible above — jump here for the full house guide.
          </p>
        </div>
      </aside>
    </div>
  );
}
