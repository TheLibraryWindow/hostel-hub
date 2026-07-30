"use client";

import { composeMeetPost, type MeetComposeState } from "@/lib/meet-actions";
import { useActionState, useEffect, useRef } from "react";

const initial: MeetComposeState = {};

export function MeetComposer() {
  const [state, action, pending] = useActionState(composeMeetPost, initial);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <form
      ref={formRef}
      action={action}
      className="rounded-[var(--radius-lg)] bg-surface-elevated px-4 py-4 shadow-soft ring-1 ring-border/50"
    >
      <label htmlFor="meet-kind" className="type-label text-text-muted">
        Share with people staying now
      </label>
      <select
        id="meet-kind"
        name="kind"
        defaultValue="hangout"
        className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
      >
        <option value="hangout">Hangout</option>
        <option value="looking-for">Looking for</option>
        <option value="offer">Offer</option>
        <option value="tip">Tip</option>
      </select>
      <label htmlFor="meet-body" className="sr-only">
        Your message
      </label>
      <textarea
        id="meet-body"
        name="body"
        rows={3}
        maxLength={280}
        required
        placeholder="Invite someone for dinner, share a tip, or ask to join a walk…"
        className="mt-3 w-full resize-none rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm placeholder:text-text-muted"
      />
      <p className="mt-2 type-caption text-text-muted">
        Visible only to guests with an active stay here. Room and bed numbers stay private.
      </p>
      {state.error ? (
        <p className="mt-2 type-body-sm text-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="mt-2 type-body-sm text-success" role="status">
          Posted to Meet.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="mt-3 w-full rounded-full bg-accent-primary px-5 py-3 type-body-sm font-medium text-text-on-accent hover:bg-accent-primary-hover disabled:opacity-60"
      >
        {pending ? "Posting…" : "Share with the house"}
      </button>
    </form>
  );
}
