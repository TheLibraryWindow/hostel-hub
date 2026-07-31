"use client";

import { useActionState, useId } from "react";
import {
  HOUSE_INFO_ICON_OPTIONS,
  HouseInfoIcon,
} from "@/components/shared/HouseInfoIcon";
import type { Hostel, HouseInfoCard } from "@/lib/types";
import {
  createStaffAnnouncement,
  createStaffHouseInfoCard,
  deleteStaffHouseInfoCard,
  moveStaffHouseInfoCard,
  saveHouseContent,
  updateStaffHouseInfoCard,
  type StaffFormState,
} from "@/lib/staff-actions";

const initial: StaffFormState = {};

function Field({
  name,
  label,
  defaultValue,
  multiline = false,
}: {
  name: string;
  label: string;
  defaultValue: string;
  multiline?: boolean;
}) {
  const className =
    "mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm";
  return (
    <div>
      <label htmlFor={name} className="type-label text-text-muted">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={name}
          name={name}
          rows={3}
          defaultValue={defaultValue}
          className={`${className} resize-y`}
        />
      ) : (
        <input id={name} name={name} defaultValue={defaultValue} className={className} />
      )}
    </div>
  );
}

/** Stay essentials — Wi‑Fi, doors, hours and facility notes for the guest check-in card. */
export function HouseContentForm({ hostel }: { hostel: Hostel }) {
  const [state, action, pending] = useActionState(saveHouseContent, initial);

  return (
    <form action={action} className="space-y-6" key={hostel.wifiNetwork + hostel.checkInTime}>
      <div>
        <h3 className="staff-title">Access</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field name="wifiNetwork" label="Wi‑Fi network" defaultValue={hostel.wifiNetwork} />
          <Field name="wifiPassword" label="Wi‑Fi password" defaultValue={hostel.wifiPassword} />
          <Field
            name="buildingDoorCode"
            label="Building door code"
            defaultValue={hostel.buildingDoorCode ?? ""}
          />
          <Field
            name="roomDoorCode"
            label="Room / dorm code"
            defaultValue={hostel.roomDoorCode ?? ""}
          />
          <Field
            name="receptionPhone"
            label="Reception phone"
            defaultValue={hostel.receptionPhone}
          />
          <Field
            name="emergencyContact"
            label="Emergency contact"
            defaultValue={hostel.emergencyContact}
          />
        </div>
        <div className="mt-4 space-y-4">
          <Field
            name="evacuationGuidance"
            label="Exit / evacuation guidance"
            defaultValue={hostel.evacuationGuidance}
            multiline
          />
          <Field
            name="keyInstructions"
            label="Key / entry instructions"
            defaultValue={hostel.keyInstructions}
            multiline
          />
          <Field
            name="entryNotes"
            label="Late arrival notes"
            defaultValue={hostel.entryNotes}
            multiline
          />
        </div>
      </div>

      <div>
        <h3 className="staff-title">Hours & facilities</h3>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field
            name="receptionHours"
            label="Reception hours"
            defaultValue={hostel.receptionHours}
          />
          <Field
            name="checkInTime"
            label="Check-in time"
            defaultValue={hostel.checkInTime}
          />
          <Field
            name="checkoutTime"
            label="Check-out time"
            defaultValue={hostel.checkoutTime}
          />
          <Field
            name="kitchenHours"
            label="Kitchen hours"
            defaultValue={hostel.kitchenHours}
          />
          <Field name="quietHours" label="Quiet hours" defaultValue={hostel.quietHours} />
        </div>
        <div className="mt-4 space-y-4">
          <Field
            name="breakfastInfo"
            label="Breakfast"
            defaultValue={hostel.breakfastInfo}
            multiline
          />
          <Field
            name="laundryInfo"
            label="Laundry"
            defaultValue={hostel.laundryInfo}
            multiline
          />
          <Field
            name="luggageStorage"
            label="Luggage storage"
            defaultValue={hostel.luggageStorage}
            multiline
          />
        </div>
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
        {pending ? "Saving…" : "Save essentials"}
      </button>
    </form>
  );
}

export function AnnouncementForm({
  infoCards = [],
  defaultInfoCardId = "",
}: {
  infoCards?: HouseInfoCard[];
  defaultInfoCardId?: string;
}) {
  const [state, action, pending] = useActionState(createStaffAnnouncement, initial);

  return (
    <form action={action} className="space-y-4">
      <Field name="title" label="Title" defaultValue="" />
      <Field name="message" label="Message" defaultValue="" multiline />
      <div>
        <label htmlFor="infoCardId" className="type-label text-text-muted">
          Open Info card (optional)
        </label>
        <select
          id="infoCardId"
          name="infoCardId"
          defaultValue={defaultInfoCardId}
          className="mt-2 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
        >
          <option value="">House guide (all cards)</option>
          {infoCards.map((card) => (
            <option key={card.id} value={card.id}>
              {card.title}
            </option>
          ))}
        </select>
        <p className="mt-1.5 type-caption text-text-muted">
          Guests tap the notice link to open that guide card on Info.
        </p>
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
        {pending ? "Publishing…" : "Publish announcement"}
      </button>
    </form>
  );
}

function IconPicker({
  name,
  defaultValue,
}: {
  name: string;
  defaultValue: string;
}) {
  const groupId = useId();
  return (
    <fieldset className="staff-icon-picker">
      <legend className="type-label text-text-muted">Icon</legend>
      <div className="staff-icon-picker__grid mt-2">
        {HOUSE_INFO_ICON_OPTIONS.map((opt) => (
          <label key={opt.id} className="staff-icon-picker__option">
            <input
              type="radio"
              name={name}
              value={opt.id}
              defaultChecked={opt.id === defaultValue}
              className="sr-only"
              aria-describedby={`${groupId}-${opt.id}`}
            />
            <span className="staff-icon-picker__face" aria-hidden>
              <HouseInfoIcon iconId={opt.id} />
            </span>
            <span id={`${groupId}-${opt.id}`} className="staff-icon-picker__label">
              {opt.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function FormFeedback({ state }: { state: StaffFormState }) {
  return (
    <>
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
    </>
  );
}

export function HouseInfoCardCreateForm() {
  const [state, action, pending] = useActionState(createStaffHouseInfoCard, initial);

  return (
    <form action={action} className="space-y-4">
      <Field name="title" label="Title" defaultValue="" />
      <IconPicker name="iconId" defaultValue="general" />
      <Field
        name="body"
        label="Rules / content"
        defaultValue=""
        multiline
      />
      <FormFeedback state={state} />
      <button
        type="submit"
        disabled={pending}
        className="staff-ops__primary disabled:opacity-60"
      >
        {pending ? "Adding…" : "Add guide card"}
      </button>
    </form>
  );
}

function HouseInfoCardEditRow({ card }: { card: HouseInfoCard }) {
  const [editState, editAction, editPending] = useActionState(
    updateStaffHouseInfoCard,
    initial,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    deleteStaffHouseInfoCard,
    initial,
  );
  const [moveState, moveAction, movePending] = useActionState(
    moveStaffHouseInfoCard,
    initial,
  );
  const pending = editPending || deletePending || movePending;
  const feedback = editState.error || editState.success
    ? editState
    : deleteState.error || deleteState.success
      ? deleteState
      : moveState;

  return (
    <li className="staff-info-card">
      <form action={editAction} className="space-y-3">
        <input type="hidden" name="cardId" value={card.id} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="staff-info-card__icon" aria-hidden>
            <HouseInfoIcon iconId={card.iconId} />
          </span>
          <input
            name="title"
            defaultValue={card.title}
            className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 type-body-sm font-medium"
            aria-label="Card title"
          />
        </div>
        <IconPicker name="iconId" defaultValue={card.iconId} />
        <textarea
          name="body"
          rows={4}
          defaultValue={card.body}
          className="w-full resize-y rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2.5 type-body-sm"
          aria-label="Card content"
        />
        <div className="staff-ops__btn-row">
          <button
            type="submit"
            disabled={pending}
            className="staff-ops__primary disabled:opacity-60"
          >
            {editPending ? "Saving…" : "Save"}
          </button>
        </div>
      </form>
      <div className="staff-ops__btn-row mt-3">
        <form action={moveAction}>
          <input type="hidden" name="cardId" value={card.id} />
          <input type="hidden" name="direction" value="up" />
          <button
            type="submit"
            disabled={pending}
            className="staff-ops__ghost disabled:opacity-60"
          >
            Move up
          </button>
        </form>
        <form action={moveAction}>
          <input type="hidden" name="cardId" value={card.id} />
          <input type="hidden" name="direction" value="down" />
          <button
            type="submit"
            disabled={pending}
            className="staff-ops__ghost disabled:opacity-60"
          >
            Move down
          </button>
        </form>
        <form action={deleteAction}>
          <input type="hidden" name="cardId" value={card.id} />
          <button
            type="submit"
            disabled={pending}
            className="staff-ops__ghost staff-ops__ghost--danger disabled:opacity-60"
          >
            {deletePending ? "Removing…" : "Delete"}
          </button>
        </form>
      </div>
      <div className="mt-2">
        <FormFeedback state={feedback} />
      </div>
    </li>
  );
}

export function HouseInfoCardsManager({ cards }: { cards: HouseInfoCard[] }) {
  return (
    <div className="space-y-6">
      <HouseInfoCardCreateForm />
      {cards.length === 0 ? (
        <p className="type-body-sm text-text-secondary" role="status">
          No guide cards yet — add kitchen, cinema, or communal rules for guest
          Info.
        </p>
      ) : (
        <ul className="space-y-4">
          {cards.map((card) => (
            <HouseInfoCardEditRow key={card.id} card={card} />
          ))}
        </ul>
      )}
    </div>
  );
}
