"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { CopyButton } from "@/components/ui/CopyButton";
import { StatusChip } from "@/components/ui/StatusChip";
import { recordStamp, type StayBubbleId } from "@/data/demo/badge-store";
import type { EntryMethod } from "@/lib/types";

function entryLabel(method: EntryMethod): string {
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

function CheckInRow({
  label,
  value,
  copyValue,
  mono = false,
  hint,
}: {
  label: string;
  value: string;
  copyValue?: string;
  mono?: boolean;
  hint?: string;
}) {
  return (
    <div className="house-checkin__row">
      <div className="min-w-0">
        <p className="house-checkin__label">{label}</p>
        <p
          className={`house-checkin__value${mono ? " house-checkin__value--mono" : ""}`}
        >
          {value}
        </p>
        {hint ? <p className="house-checkin__hint">{hint}</p> : null}
      </div>
      {copyValue ? <CopyButton value={copyValue} label="Copy" /> : null}
    </div>
  );
}

/**
 * Personal check-in card — stay essentials only.
 * Facility rules live on Info (`/guest/info`).
 */
export function HouseCheckInCard({
  stayId,
  roomLabel,
  bedLabel,
  roomHidden,
  nights,
  checkOutLabel,
  checkoutTime,
  wifiNetwork,
  wifiPassword,
  entryMethod,
  buildingDoorCode,
  roomDoorCode,
  keyInstructions,
  entryNotes,
  receptionPhone,
  receptionHours,
}: {
  stayId: string;
  roomLabel: string;
  bedLabel: string;
  roomHidden: boolean;
  nights: number;
  checkOutLabel: string;
  checkoutTime: string;
  wifiNetwork: string;
  wifiPassword: string;
  entryMethod: EntryMethod;
  buildingDoorCode: string | null;
  roomDoorCode: string | null;
  keyInstructions: string;
  entryNotes: string;
  receptionPhone: string;
  receptionHours: string;
}) {
  const stamped = useRef(false);

  useEffect(() => {
    if (stamped.current) return;
    stamped.current = true;
    for (const id of ["wifi", "doors", "checkout"] as StayBubbleId[]) {
      recordStamp(stayId, id);
    }
  }, [stayId]);

  const nightsCopy =
    nights === 0
      ? "Check-out today"
      : `${nights} night${nights === 1 ? "" : "s"} left`;

  return (
    <section className="house-checkin animate-fade-rise" aria-label="Your check-in card">
      <header className="house-checkin__head">
        <div className="flex flex-wrap items-center gap-2">
          <p className="type-label text-text-muted">Check-in card</p>
          <StatusChip tone="success">Active</StatusChip>
        </div>
        <p className="mt-2 type-body-sm text-text-secondary">
          Essentials for tonight — Wi‑Fi, doors, bed, and when you leave.
        </p>
      </header>

      <div className="house-checkin__block">
        {roomHidden ? (
          <CheckInRow label="Room" value="Ask reception" />
        ) : (
          <>
            <CheckInRow label="Room" value={roomLabel} />
            <CheckInRow label="Bed" value={bedLabel} />
          </>
        )}
        <CheckInRow
          label="Leaving"
          value={`${checkOutLabel} · ${checkoutTime}`}
          hint={nightsCopy}
        />
      </div>

      <div className="house-checkin__block">
        <CheckInRow
          label="Wi-Fi"
          value={wifiNetwork}
          copyValue={wifiNetwork}
          mono
        />
        <CheckInRow
          label="Password"
          value={wifiPassword}
          copyValue={wifiPassword}
          mono
        />
      </div>

      <div className="house-checkin__block">
        {buildingDoorCode ? (
          <CheckInRow
            label="Building door"
            value={buildingDoorCode}
            copyValue={buildingDoorCode}
            mono
          />
        ) : (
          <CheckInRow label="Entry" value={entryLabel(entryMethod)} />
        )}
        {roomDoorCode ? (
          <CheckInRow
            label="Room / dorm"
            value={roomDoorCode}
            copyValue={roomDoorCode}
            mono
          />
        ) : null}
        {keyInstructions ? (
          <p className="house-checkin__note">{keyInstructions}</p>
        ) : null}
        {entryNotes ? (
          <p className="house-checkin__note house-checkin__note--muted">
            {entryNotes}
          </p>
        ) : null}
      </div>

      <div className="house-checkin__block house-checkin__block--last">
        <CheckInRow
          label="Reception"
          value={receptionHours}
          hint={receptionPhone}
          copyValue={receptionPhone}
        />
        <a
          href={`tel:${receptionPhone.replace(/\s/g, "")}`}
          className="house-checkin__call"
        >
          Call reception
        </a>
      </div>

      <Link href="/guest/info" className="house-checkin__guide-link">
        <span>
          <span className="type-label text-text-muted">House guide</span>
          <span className="mt-1 block type-body-sm font-medium text-text-primary">
            Kitchen, courtyard, cinema &amp; house rules
          </span>
        </span>
        <span aria-hidden className="house-checkin__guide-arrow">
          →
        </span>
      </Link>
    </section>
  );
}
