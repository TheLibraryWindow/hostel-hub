"use client";

import { useEffect, useState } from "react";
import type { MeetPost, MeetPostKind, Traveller } from "@/lib/types";
import { formatRelativeTime } from "@/lib/guest";
import { StatusChip } from "@/components/ui/StatusChip";
import {
  resolveGuestPhoto,
  subscribeGuestPhotos,
} from "@/data/demo/guest-photo-store";

const kindLabel: Record<MeetPostKind, string> = {
  "looking-for": "Looking for",
  hangout: "Hangout",
  offer: "Offer",
  tip: "Tip",
};

const kindTone: Record<MeetPostKind, "info" | "accent" | "success" | "neutral"> = {
  "looking-for": "info",
  hangout: "accent",
  offer: "success",
  tip: "neutral",
};

export function MeetPostCard({
  post,
  author,
  isOwn = false,
}: {
  post: MeetPost;
  author: Traveller;
  isOwn?: boolean;
}) {
  const [photo, setPhoto] = useState<string | null>(
    author.avatarUrl ?? null,
  );

  useEffect(() => {
    const sync = () =>
      setPhoto(resolveGuestPhoto(author.id, author.avatarUrl));
    sync();
    return subscribeGuestPhotos(sync);
  }, [author.id, author.avatarUrl]);

  return (
    <article className="rounded-[var(--radius-lg)] bg-surface-elevated px-4 py-4 shadow-soft ring-1 ring-border/50">
      <div className="flex items-start gap-3">
        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full bg-surface-accent">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center type-body-sm font-medium">
              {author.firstName.slice(0, 1)}
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="type-body-sm font-medium text-text-primary">
              {author.firstName}
              {isOwn ? " · you" : ""}
            </h3>
            <StatusChip tone={kindTone[post.kind]}>{kindLabel[post.kind]}</StatusChip>
          </div>
          <p className="mt-0.5 type-caption text-text-muted">
            {formatRelativeTime(post.createdAt)} · while staying here
          </p>
          <p className="mt-3 type-body-sm text-text-secondary">{post.body}</p>
        </div>
      </div>
    </article>
  );
}
