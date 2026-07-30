"use client";

import { useState } from "react";

export function QuickAccessPanel({
  wifiNetwork,
  wifiPassword,
  receptionPhone,
  receptionHours,
}: {
  wifiNetwork: string;
  wifiPassword: string;
  receptionPhone: string;
  receptionHours: string;
}) {
  const [copied, setCopied] = useState<"wifi" | "phone" | null>(null);

  async function copy(value: string, key: "wifi" | "phone") {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1600);
    } catch {
      setCopied(null);
    }
  }

  return (
    <section aria-label="Quick access" className="grid grid-cols-2 gap-3">
      <button
        type="button"
        onClick={() => copy(wifiPassword, "wifi")}
        className="rounded-[var(--radius-lg)] bg-accent-secondary-soft px-4 py-4 text-left transition-transform hover:scale-[1.01] active:scale-[0.99]"
      >
        <p className="type-label text-accent-secondary">Wi-Fi</p>
        <p className="mt-2 type-body-sm font-medium text-text-primary">{wifiNetwork}</p>
        <p className="mt-1 type-caption">
          {copied === "wifi" ? "Password copied" : "Tap to copy password"}
        </p>
      </button>
      <a
        href={`tel:${receptionPhone.replace(/\s/g, "")}`}
        className="rounded-[var(--radius-lg)] bg-accent-lavender-soft px-4 py-4 transition-transform hover:scale-[1.01] active:scale-[0.99]"
        onClick={() => copy(receptionPhone, "phone")}
      >
        <p className="type-label text-info">Reception</p>
        <p className="mt-2 type-body-sm font-medium text-text-primary">{receptionHours}</p>
        <p className="mt-1 type-caption">
          {copied === "phone" ? "Number copied" : "Call or message"}
        </p>
      </a>
    </section>
  );
}
