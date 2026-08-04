import Link from "next/link";

/** Shown on Out / People / You when stay is still pending desk check-in. */
export function GuestChapterLocked({
  chapter,
}: {
  chapter: "Out" | "People" | "Info" | "House essentials" | "You" | "Events";
}) {
  return (
    <div className="guest-locked animate-fade-rise pt-4">
      <p className="type-label text-accent-primary">Locked until check-in</p>
      <h1 className="type-page mt-2">{chapter}</h1>
      <p className="mt-3 type-body text-text-secondary max-w-prose">
        Reception unlocks this chapter when they authorise your arrival at the
        desk. Until then you can still see where and when you&apos;re staying.
      </p>
      <Link
        href="/guest"
        className="mt-6 inline-flex rounded-full bg-accent-primary px-5 py-3 type-body-sm font-medium text-text-on-accent"
      >
        Back to trip info
      </Link>
    </div>
  );
}
