"use client";

import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { CopyButton } from "@/components/ui/CopyButton";
import {
  DEMO_HOSTEL_CODE,
  DEMO_PENDING_PIN,
  DEMO_STAY_PIN,
} from "@/data/demo/credentials";

export function StaffInvitePanel({
  hostelCode,
  hostelName,
  pendingGuestName = "River",
  pendingPin = DEMO_PENDING_PIN,
  fastPathPin = DEMO_STAY_PIN,
}: {
  hostelCode: string;
  hostelName: string;
  pendingGuestName?: string;
  pendingPin?: string;
  fastPathPin?: string;
}) {
  const [origin, setOrigin] = useState("");
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

  const invitePath = useMemo(() => {
    const code = encodeURIComponent(hostelCode || DEMO_HOSTEL_CODE);
    return `/guest/access?code=${code}`;
  }, [hostelCode]);

  const inviteUrl = origin ? `${origin}${invitePath}` : invitePath;

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const url = origin ? `${origin}${invitePath}` : null;
    if (!url) return;
    QRCode.toDataURL(url, {
      width: 280,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    }).then((data) => {
      if (!cancelled) setQrDataUrl(data);
    });
    return () => {
      cancelled = true;
    };
  }, [origin, invitePath]);

  return (
    <div className="staff-invite">
      <section className="staff-panel staff-invite__qr-panel">
        <p className="staff-kicker">Scan at the desk</p>
        <h2 className="staff-title">Guest invite QR</h2>
        <p className="staff-lead">
          Opens unlock with hostel code <strong>{hostelCode}</strong> prefilled.
          Guests still enter their stay PIN.
        </p>
        <div className="staff-invite__qr">
          {qrDataUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qrDataUrl} alt={`QR code linking to ${inviteUrl}`} />
          ) : (
            <div className="staff-invite__qr-placeholder" aria-hidden />
          )}
        </div>
        <div className="staff-invite__link-row">
          <code className="staff-invite__link">{inviteUrl}</code>
        </div>
        <div className="staff-ops__btn-row staff-invite__actions">
          <CopyButton value={inviteUrl} label="Copy link" className="staff-ops__ghost" />
          <button
            type="button"
            className="staff-ops__ghost"
            onClick={() => window.print()}
          >
            Print desk card
          </button>
        </div>
      </section>

      <section className="staff-panel staff-invite__pins print-pin-card">
        <p className="staff-kicker">Printable PINs</p>
        <h2 className="staff-title">{hostelName}</h2>
        <p className="staff-lead">
          Hand the pending PIN at arrival; authorise check-in on Guests to unlock
          House / Info / Out / People.
        </p>

        <div className="staff-invite__pin-grid">
          <article className="staff-invite__pin-card">
            <p className="type-label text-text-muted">Pending arrival</p>
            <p className="staff-invite__guest">{pendingGuestName}</p>
            <p className="staff-invite__pin-label">Hostel code</p>
            <p className="staff-invite__pin-value">{hostelCode}</p>
            <p className="staff-invite__pin-label">Stay PIN</p>
            <p className="staff-invite__pin-value">{pendingPin}</p>
            <p className="type-caption mt-3">
              Sees trip info until reception checks them in.
            </p>
          </article>
          <article className="staff-invite__pin-card staff-invite__pin-card--fast">
            <p className="type-label text-text-muted">Fast path (already in)</p>
            <p className="staff-invite__guest">Maya</p>
            <p className="staff-invite__pin-label">Hostel code</p>
            <p className="staff-invite__pin-value">{hostelCode}</p>
            <p className="staff-invite__pin-label">Stay PIN</p>
            <p className="staff-invite__pin-value">{fastPathPin}</p>
            <p className="type-caption mt-3">
              Full app unlocks immediately — sales demo shortcut.
            </p>
          </article>
        </div>
      </section>
    </div>
  );
}
