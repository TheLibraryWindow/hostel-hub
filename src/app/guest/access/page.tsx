import type { Metadata } from "next";
import { GuestAccessForm } from "@/components/guest/GuestAccessForm";
import { GuestPageShell } from "@/components/guest/GuestPageShell";
import { getGuestStayId } from "@/lib/guest-actions";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Unlock stay",
};

function AccessMark() {
  return (
    <span className="guest-access__mark" aria-hidden>
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" />
      </svg>
    </span>
  );
}

export default async function GuestAccessPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string; pin?: string; hostel?: string }>;
}) {
  const stayId = await getGuestStayId();
  if (stayId) {
    redirect("/guest");
  }

  const params = await searchParams;
  const initialHostelCode = params.code ?? params.hostel;
  const initialPin = params.pin;

  return (
    <GuestPageShell showNav={false}>
      <div className="guest-access animate-fade-rise pt-2">
        <p className="type-label text-accent-primary">Chapter 01</p>
        <div className="guest-access__title-row mt-3">
          <AccessMark />
          <h1 className="type-page">Unlock your stay</h1>
        </div>
        <ul className="guest-access__trail" aria-label="What opens next">
          <li>
            <span className="guest-access__trail-icon" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5a9 9 0 0 1 14 0" />
                <path d="M8.5 15.5a4.5 4.5 0 0 1 7 0" />
                <path d="M12 19h.01" />
              </svg>
            </span>
            Wi‑Fi
          </li>
          <li>
            <span className="guest-access__trail-icon" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z" />
              </svg>
            </span>
            House
          </li>
          <li>
            <span className="guest-access__trail-icon" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="8" />
                <path d="m10.5 10.5 5-1.5-1.5 5-5 1.5 1.5-5Z" />
              </svg>
            </span>
            Out
          </li>
          <li>
            <span className="guest-access__trail-icon" aria-hidden>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                <path d="M15.5 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z" />
                <path d="M3.5 19.5a5 5 0 0 1 10 0" />
                <path d="M10.5 19.5a5 5 0 0 1 10 0" />
              </svg>
            </span>
            People
          </li>
        </ul>
        <GuestAccessForm
          initialHostelCode={initialHostelCode}
          initialPin={initialPin}
        />
      </div>
    </GuestPageShell>
  );
}
