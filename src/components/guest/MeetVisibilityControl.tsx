"use client";

import { useEffect, useState } from "react";
import {
  MEET_VISIBILITY_LABELS,
  getMeetVisibility,
  setMeetVisibility,
  subscribeMeetVisibility,
  type MeetVisibility,
} from "@/data/demo/meet-visibility";

export function MeetVisibilityControl({
  travellerId,
}: {
  travellerId: string;
}) {
  const [value, setValue] = useState<MeetVisibility>("on-people");

  useEffect(() => {
    const sync = () => setValue(getMeetVisibility(travellerId));
    sync();
    return subscribeMeetVisibility(sync);
  }, [travellerId]);

  return (
    <section
      className="rounded-[var(--radius-lg)] border border-border bg-surface-elevated/90 px-4 py-4"
      aria-labelledby="meet-visibility-heading"
    >
      <h2 id="meet-visibility-heading" className="type-section">
        People visibility
      </h2>
      <p className="mt-1 type-caption text-text-secondary">
        Choose whether other guests can find you on People. Reception still sees
        you on the staff roster either way.
      </p>
      <div className="mt-4 grid gap-2">
        {(Object.keys(MEET_VISIBILITY_LABELS) as MeetVisibility[]).map((id) => {
          const meta = MEET_VISIBILITY_LABELS[id];
          const active = value === id;
          return (
            <button
              key={id}
              type="button"
              className={`meet-vis-option${active ? " meet-vis-option--active" : ""}`}
              aria-pressed={active}
              onClick={() => {
                setMeetVisibility(travellerId, id);
                setValue(id);
              }}
            >
              <span className="meet-vis-option__title">{meta.title}</span>
              <span className="meet-vis-option__hint">{meta.hint}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
