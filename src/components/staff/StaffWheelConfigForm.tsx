"use client";

import { useActionState, useState } from "react";
import {
  blankWheelSlice,
  DEFAULT_WHEEL_SLICES,
  WHEEL_ICON_OPTIONS,
  WHEEL_SLICE_MAX,
  WHEEL_SLICE_MIN,
  type WheelSlice,
} from "@/lib/wheel-config";
import {
  saveWheelConfig,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

/** Admin — customise guest reward wheel prizes. */
export function StaffWheelConfigForm({
  initialSlices,
}: {
  initialSlices: WheelSlice[];
}) {
  const [slices, setSlices] = useState<WheelSlice[]>(initialSlices);
  const [state, action, pending] = useActionState(saveWheelConfig, initial);

  function updateSlice(index: number, patch: Partial<WheelSlice>) {
    setSlices((prev) =>
      prev.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }

  function addSlice() {
    setSlices((prev) => {
      if (prev.length >= WHEEL_SLICE_MAX) return prev;
      return [...prev, blankWheelSlice(prev.length)];
    });
  }

  function removeSlice(index: number) {
    setSlices((prev) => {
      if (prev.length <= WHEEL_SLICE_MIN) return prev;
      return prev.filter((_, i) => i !== index);
    });
  }

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="sliceCount" value={slices.length} />

      <ul className="staff-wheel-list">
        {slices.map((slice, index) => (
          <li key={slice.id} className="staff-wheel-row">
            <input type="hidden" name={`id_${index}`} value={slice.id} />
            <div
              className="staff-wheel-row__swatch"
              style={{ background: slice.color }}
              aria-hidden
            />
            <div className="staff-form-grid staff-wheel-row__fields">
              <label className="staff-field">
                <span>Prize label</span>
                <input
                  name={`label_${index}`}
                  value={slice.label}
                  onChange={(e) =>
                    updateSlice(index, { label: e.target.value })
                  }
                  required
                  maxLength={40}
                />
              </label>
              <label className="staff-field">
                <span>Icon</span>
                <select
                  name={`icon_${index}`}
                  value={slice.icon}
                  onChange={(e) =>
                    updateSlice(index, {
                      icon: e.target.value as WheelSlice["icon"],
                    })
                  }
                >
                  {WHEEL_ICON_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="staff-field">
                <span>Colour</span>
                <input
                  type="color"
                  name={`color_${index}`}
                  value={slice.color}
                  onChange={(e) =>
                    updateSlice(index, { color: e.target.value })
                  }
                />
              </label>
              <label className="staff-field staff-field--wide">
                <span>Claim detail (guest + desk)</span>
                <input
                  name={`detail_${index}`}
                  value={slice.detail}
                  onChange={(e) =>
                    updateSlice(index, { detail: e.target.value })
                  }
                  required
                  maxLength={160}
                />
              </label>
            </div>
            <button
              type="button"
              className="staff-ops__ghost staff-wheel-row__remove"
              disabled={slices.length <= WHEEL_SLICE_MIN}
              onClick={() => removeSlice(index)}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>

      <div className="staff-ops__btn-row flex flex-wrap gap-2">
        <button
          type="button"
          className="staff-ops__ghost"
          disabled={slices.length >= WHEEL_SLICE_MAX}
          onClick={addSlice}
        >
          Add prize ({slices.length}/{WHEEL_SLICE_MAX})
        </button>
        <button
          type="button"
          className="staff-ops__ghost"
          onClick={() => setSlices(DEFAULT_WHEEL_SLICES.map((s) => ({ ...s })))}
        >
          Reset to demo defaults
        </button>
      </div>

      {state.error ? (
        <p className="type-body-sm text-error" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.success ? (
        <p className="type-body-sm text-success" role="status">
          {state.success}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save wheel prizes"}
      </button>
    </form>
  );
}
