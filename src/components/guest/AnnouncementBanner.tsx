import type { Announcement } from "@/lib/types";
import Link from "next/link";

export function AnnouncementBanner({ announcement }: { announcement: Announcement }) {
  return (
    <aside
      className="rounded-[var(--radius-lg)] bg-surface-inverse px-5 py-4 text-text-inverse shadow-soft"
      aria-label="Hostel notice"
    >
      <p className="type-label text-accent-peach/90">Hostel notice</p>
      <h2 className="mt-2 type-card text-text-inverse">{announcement.title}</h2>
      <p className="mt-2 type-body-sm text-text-inverse/80">{announcement.message}</p>
      {announcement.actionLabel && announcement.actionHref ? (
        <Link
          href={announcement.actionHref}
          className="mt-4 inline-flex type-body-sm font-medium text-accent-peach underline-offset-4 hover:underline"
        >
          {announcement.actionLabel}
        </Link>
      ) : null}
    </aside>
  );
}
