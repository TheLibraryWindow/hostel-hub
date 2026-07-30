"use client";

import { useEffect, useRef, useState } from "react";
import {
  fileToDemoDataUrl,
  resolveGuestPhoto,
  setGuestPhoto,
  subscribeGuestPhotos,
} from "@/data/demo/guest-photo-store";

export function GuestPhotoUploader({
  travellerId,
  firstName,
  seedAvatarUrl,
}: {
  travellerId: string;
  firstName: string;
  seedAvatarUrl?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const sync = () =>
      setPhoto(resolveGuestPhoto(travellerId, seedAvatarUrl));
    sync();
    return subscribeGuestPhotos(sync);
  }, [travellerId, seedAvatarUrl]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const dataUrl = await fileToDemoDataUrl(file);
      setGuestPhoto(travellerId, dataUrl);
      setPhoto(dataUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className="flex items-start gap-4">
      <div
        className="relative h-20 w-20 shrink-0 overflow-hidden bg-surface-accent ring-2 ring-border/60"
        style={{ borderRadius: "var(--radius-lg)" }}
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center type-section">
            {firstName.slice(0, 1)}
          </span>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="type-label text-text-muted">Your photo</p>
        <p className="mt-1 type-caption text-text-secondary">
          Reception can see this on the staff guest list for your stay. Not shown
          with room numbers on People.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            className="bg-accent-primary px-3.5 py-2 type-caption font-semibold text-text-on-accent disabled:opacity-50"
            style={{ borderRadius: "var(--radius-control)" }}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? "Saving…" : photo ? "Replace photo" : "Upload photo"}
          </button>
          {photo ? (
            <button
              type="button"
              className="border border-border px-3.5 py-2 type-caption font-medium"
              style={{ borderRadius: "var(--radius-control)" }}
              onClick={() => {
                setGuestPhoto(travellerId, null);
                setPhoto(resolveGuestPhoto(travellerId, seedAvatarUrl));
              }}
            >
              Remove upload
            </button>
          ) : null}
        </div>
        {error ? (
          <p className="mt-2 type-caption text-error" role="alert">
            {error}
          </p>
        ) : null}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>
    </div>
  );
}
