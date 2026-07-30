"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { MeetPost, Traveller } from "@/lib/types";
import { GuestPhotoUploader } from "@/components/guest/GuestPhotoUploader";
import { HostelDisplayName } from "@/components/guest/HostelDisplayName";
import { MeetPostCard } from "@/components/guest/MeetPostCard";
import { MeetVisibilityControl } from "@/components/guest/MeetVisibilityControl";
import { StatusChip } from "@/components/ui/StatusChip";
import { formatStayDate } from "@/lib/guest";

export function TravellerProfile({
  traveller,
  hostelId,
  hostelName,
  city,
  checkIn,
  checkOut,
  ownPosts,
  badgesSlot,
}: {
  traveller: Traveller;
  hostelId: string;
  hostelName: string;
  city: string;
  checkIn: string;
  checkOut: string;
  ownPosts: { post: MeetPost; author: Traveller }[];
  badgesSlot?: ReactNode;
}) {
  return (
    <div className="guest-you space-y-8">
      <div className="guest-you__main space-y-8">
        <header className="animate-fade-rise">
          <p className="type-label text-text-muted">You</p>
          <h1 className="mt-2 type-page">{traveller.firstName}</h1>
          <p className="mt-1 type-body-sm text-text-secondary">
            {traveller.homeCity ? `From ${traveller.homeCity} · ` : ""}
            Staying at{" "}
            <HostelDisplayName hostelId={hostelId} fallback={hostelName} />,{" "}
            {city}
          </p>
          <p className="mt-1 type-caption text-text-muted">
            {formatStayDate(checkIn)} → {formatStayDate(checkOut)}
          </p>

          <div className="mt-5">
            <GuestPhotoUploader
              travellerId={traveller.id}
              firstName={traveller.firstName}
              seedAvatarUrl={traveller.avatarUrl}
            />
          </div>

          <div className="mt-5">
            <MeetVisibilityControl travellerId={traveller.id} />
          </div>

          {traveller.bio ? (
            <p className="mt-4 type-body text-text-secondary">{traveller.bio}</p>
          ) : null}
          <div className="mt-4 flex flex-wrap gap-2">
            {traveller.languages.map((lang) => (
              <StatusChip key={lang} tone="info">
                {lang}
              </StatusChip>
            ))}
            {(traveller.interests ?? []).map((interest) => (
              <StatusChip key={interest} tone="neutral">
                {interest}
              </StatusChip>
            ))}
          </div>
        </header>

        <section
          className="animate-fade-rise animate-delay-2"
          aria-labelledby="your-posts-heading"
        >
          <div className="flex items-end justify-between gap-3">
            <h2 id="your-posts-heading" className="type-section">
              Your posts this stay
            </h2>
            <Link
              href="/guest/meet"
              className="type-body-sm font-medium text-accent-primary"
            >
              Open People
            </Link>
          </div>
          {ownPosts.length === 0 ? (
            <p className="mt-3 type-body-sm text-text-secondary">
              You haven’t posted yet. Share a hangout, tip, or invite on People.
            </p>
          ) : (
            <div className="mt-3 space-y-3">
              {ownPosts.map(({ post, author }) => (
                <MeetPostCard key={post.id} post={post} author={author} isOwn />
              ))}
            </div>
          )}
        </section>
      </div>

      {badgesSlot ? (
        <aside className="guest-you__rewards">{badgesSlot}</aside>
      ) : null}
    </div>
  );
}
