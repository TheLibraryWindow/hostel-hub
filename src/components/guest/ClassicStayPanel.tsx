"use client";

import { useMemo, useState, type ReactNode } from "react";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusChip } from "@/components/ui/StatusChip";
import type { StayOrbitData } from "@/components/guest/StayOrbit";
import type { StayBubbleId } from "@/data/demo/badge-store";

const TITLES: Record<StayBubbleId, string> = {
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

function Row({
  label,
  value,
  copyValue,
}: {
  label: string;
  value: string;
  copyValue?: string;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-white/10 py-2.5 first:pt-0 last:border-0 last:pb-0">
      <div className="min-w-0">
        <p className="type-caption text-text-inverse/55">{label}</p>
        <p className="mt-0.5 type-body-sm font-medium break-words text-text-inverse">
          {value}
        </p>
      </div>
      {copyValue ? <CopyButton value={copyValue} /> : null}
    </div>
  );
}

function Accordion({
  id,
  title,
  open,
  onToggle,
  children,
  alert = false,
}: {
  id: string;
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  alert?: boolean;
}) {
  return (
    <section
      className={`rounded-[1.25rem] ${alert ? "bg-error-soft text-text-primary" : "bg-black/25 text-text-inverse"}`}
    >
      <button
        type="button"
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        <h3 className="type-label opacity-80">{title}</h3>
        <span className="type-body-sm opacity-70">{open ? "−" : "+"}</span>
      </button>
      {open ? (
        <div id={id} className="px-4 pb-4">
          {children}
        </div>
      ) : null}
    </section>
  );
}

/** Clear non-bubble House UI when staff disables the bubble experience. */
export function ClassicStayPanel({ data }: { data: StayOrbitData }) {
  const [open, setOpen] = useState<StayBubbleId | null>("doors");

  const toggle = (id: StayBubbleId) =>
    setOpen((prev) => (prev === id ? null : id));

  const bodies = useMemo(() => {
    return {
      doors: (
        <>
          <p className="mb-2 type-body-sm text-text-inverse/80">
            {data.keyInstructions}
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
        </>
      ),
      bed: data.roomHidden ? (
        <p className="type-body-sm text-text-inverse/80">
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
          <Row label="Phone" value={data.receptionPhone} copyValue={data.receptionPhone} />
        </>
      ),
      house: (
        <ul className="space-y-2">
          {data.houseRules.map((rule) => (
            <li key={rule} className="type-body-sm text-text-inverse/80">
              {rule}
            </li>
          ))}
        </ul>
      ),
      daily: (
        <>
          <Row label="Breakfast" value={data.breakfastInfo} />
          <Row label="Kitchen" value={data.kitchenHours} />
          <Row label="Laundry" value={data.laundryInfo} />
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
          <Row label="Contact" value={data.emergencyContact} copyValue={data.emergencyContact} />
          <p className="mt-2 type-body-sm text-text-secondary">{data.evacuationGuidance}</p>
        </>
      ),
    } satisfies Record<StayBubbleId, ReactNode>;
  }, [data]);

  const order: StayBubbleId[] = [
    "doors",
    "bed",
    "checkout",
    "wifi",
    "reception",
    "house",
    "daily",
    "map",
    "emergency",
  ];

  return (
    <article className="overflow-hidden rounded-[var(--radius-xl)] bg-surface-inverse text-text-inverse shadow-lift">
      <div className="px-5 pt-5 pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="type-label text-accent-peach/90">Stay details</p>
            <h2 className="mt-1.5 font-[family-name:var(--font-syne)] text-2xl tracking-tight">
              {data.hostelName}
            </h2>
            <p className="mt-1 type-body-sm text-text-inverse/70">
              {data.neighbourhood}, {data.city}
            </p>
          </div>
          <StatusChip tone="success">Guest</StatusChip>
        </div>
      </div>
      <div className="space-y-2 px-4 pb-5">
        {order.map((id) => (
          <Accordion
            key={id}
            id={`classic-${id}`}
            title={TITLES[id]}
            open={open === id}
            onToggle={() => toggle(id)}
            alert={id === "emergency"}
          >
            {bodies[id]}
          </Accordion>
        ))}
      </div>
    </article>
  );
}
