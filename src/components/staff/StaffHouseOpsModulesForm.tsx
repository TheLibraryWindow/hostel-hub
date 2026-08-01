"use client";

import { useActionState, useState } from "react";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { HOUSE_OPS_MODULE_META } from "@/lib/house-ops-modules";
import type { HouseOpsModules } from "@/lib/types";
import {
  saveHouseOpsModules,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

function ModuleSwitch({
  label,
  blurb,
  checked,
  onChange,
  disabled,
  nested,
}: {
  label: string;
  blurb: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  nested?: boolean;
}) {
  return (
    <div
      className={`staff-field staff-field--toggle${nested ? " staff-field--nested" : ""}${disabled ? " staff-field--disabled" : ""}`}
    >
      <div>
        <span>{label}</span>
        <p className="staff-hint">{blurb}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-disabled={disabled || undefined}
        disabled={disabled}
        className={`staff-switch${checked ? " staff-switch--on" : ""}`}
        onClick={() => {
          if (!disabled) onChange(!checked);
        }}
      >
        <span className="staff-switch__knob" />
      </button>
    </div>
  );
}

/** Admin — turn House ops panels on/off for this hostel. */
export function StaffHouseOpsModulesForm({
  initialModules,
}: {
  initialModules: HouseOpsModules;
}) {
  const [modules, setModules] = useState(initialModules);
  const [state, action, pending] = useActionState(saveHouseOpsModules, initial);

  function setKey<K extends keyof HouseOpsModules>(
    key: K,
    value: HouseOpsModules[K],
  ) {
    setModules((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "faultTickets" && !value) {
        next.guestReportIssues = false;
      }
      if (key === "guestRequests" && !value) {
        next.guestRequestApproval = false;
      }
      return next;
    });
  }

  return (
    <form action={action} className="space-y-6">
      {Object.entries(modules).map(([key, value]) => (
        <input
          key={key}
          type="hidden"
          name={key}
          value={value ? "1" : "0"}
        />
      ))}

      <div className="staff-form-grid">
        {HOUSE_OPS_MODULE_META.map((meta) => (
          <ModuleSwitch
            key={meta.key}
            label={meta.label}
            blurb={meta.blurb}
            checked={modules[meta.key]}
            onChange={(on) => setKey(meta.key, on)}
          />
        ))}
      </div>

      <div className="staff-form-grid staff-modules__nested">
        <ModuleSwitch
          nested
          label="Guest can report issues"
          blurb="“Something broken?” on guest House — needs fault tickets."
          checked={modules.guestReportIssues}
          disabled={!modules.faultTickets}
          onChange={(on) => setKey("guestReportIssues", on)}
        />
        <ModuleSwitch
          nested
          label="Require approval for guest requests"
          blurb="Guests submit from House; desk Approves or Declines. Staff and Admin see the same pending queue."
          checked={modules.guestRequestApproval}
          disabled={!modules.guestRequests}
          onChange={(on) => setKey("guestRequestApproval", on)}
        />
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
        {pending ? "Saving…" : "Save House ops modules"}
      </button>
    </form>
  );
}

/** Thin wrapper used by the admin page heading context. */
export function StaffHouseOpsModulesSection({
  modules,
}: {
  modules: HouseOpsModules;
}) {
  return (
    <>
      <StaffHeadingWithInfo
        id="admin-modules"
        title="House ops modules"
        info="Switch desk and guest queues on or off per hostel. Day-one defaults: Starter = handover + faults; Growth adds turns, lost & found, requests; Pro adds incidents, daily close, and staff roles. Reception and housekeeping log in with different demo PINs — only Owner reaches this Admin page."
      />
      <div className="mt-5">
        <StaffHouseOpsModulesForm
          key={JSON.stringify(modules)}
          initialModules={modules}
        />
      </div>
    </>
  );
}
