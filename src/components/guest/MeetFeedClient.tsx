"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MeetComposer } from "@/components/guest/MeetComposer";
import { MeetPostCard } from "@/components/guest/MeetPostCard";
import {
  isVisibleOnPeople,
  subscribeMeetVisibility,
} from "@/data/demo/meet-visibility";
import type { MeetPost, Traveller } from "@/lib/types";

type FeedRow = {
  post: MeetPost;
  author: Traveller;
  isOwn: boolean;
};

export function MeetFeedClient({
  hostelName,
  travellerId,
  rows,
}: {
  hostelName: string;
  travellerId: string;
  stayId: string;
  rows: FeedRow[];
}) {
  const [tick, setTick] = useState(0);

  useEffect(() => subscribeMeetVisibility(() => setTick((n) => n + 1)), []);

  const selfVisible = useMemo(() => {
    void tick;
    return isVisibleOnPeople(travellerId);
  }, [travellerId, tick]);

  const visibleRows = useMemo(() => {
    void tick;
    return rows.filter((row) => {
      if (row.isOwn) return selfVisible;
      return isVisibleOnPeople(row.author.id);
    });
  }, [rows, selfVisible, tick]);

  return (
    <>
      <header className="guest-meet__intro animate-fade-rise">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="type-label text-text-muted">People</p>
            <h1 className="mt-2 type-page">In the house now</h1>
          </div>
          <Link
            href="/guest/you"
            className="shrink-0 type-body-sm font-medium text-accent-primary"
          >
            Your profile
          </Link>
        </div>
        <p className="mt-2 max-w-sm type-body text-text-secondary">
          Posts from guests at {hostelName} who chose to be visible on People.
          Room and bed numbers stay private.
        </p>
      </header>

      <div className="guest-meet__composer mt-6 animate-fade-rise animate-delay-1">
        {selfVisible ? (
          <MeetComposer />
        ) : (
          <div className="rounded-[var(--radius-lg)] border border-border bg-surface-elevated/90 px-4 py-4">
            <p className="type-body-sm font-medium text-text-primary">
              Your stay is private
            </p>
            <p className="mt-1 type-caption text-text-secondary">
              Switch to “Visible on People” on You to post and appear in this
              feed.
            </p>
            <Link
              href="/guest/you"
              className="mt-3 inline-flex type-caption font-medium text-accent-primary"
            >
              Open You →
            </Link>
          </div>
        )}
      </div>

      <section
        className="guest-meet__feed mt-6 space-y-3 animate-fade-rise animate-delay-2"
        aria-label="People feed"
      >
        {visibleRows.length === 0 ? (
          <p className="type-body-sm text-text-secondary">
            {selfVisible
              ? "No public posts yet — be the first to invite someone."
              : "No visible posts right now."}
          </p>
        ) : (
          visibleRows.map(({ post, author, isOwn }) => (
            <MeetPostCard
              key={post.id}
              post={post}
              author={author}
              isOwn={isOwn}
            />
          ))
        )}
      </section>
    </>
  );
}
