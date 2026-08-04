"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import Link from "next/link";
import { StaffHeadingWithInfo } from "@/components/staff/StaffInfoTip";
import { StaffWheelConfigForm } from "@/components/staff/StaffWheelConfigForm";
import {
  COLOUR_PALETTES,
  DEFAULT_DISPLAY_NAME,
  applyPalette,
  getGuestAppearance,
  setGuestAppearance,
  subscribeGuestAppearance,
  type GuestAppearance,
} from "@/data/demo/guest-appearance";
import type { WheelSlice } from "@/lib/wheel-config";

export function StaffAppearanceForm({
  hostelId,
  wheelSlices,
}: {
  hostelId: string;
  wheelSlices: WheelSlice[];
}) {
  const [appearance, setAppearance] = useState<GuestAppearance>(() =>
    getGuestAppearance(hostelId),
  );
  const [advanced, setAdvanced] = useState(false);
  const [prizesOpen, setPrizesOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const next = getGuestAppearance(hostelId);
    setAppearance(next);
    setAdvanced(next.paletteId === "custom");
    setPrizesOpen(next.wheelEnabled);
    return subscribeGuestAppearance(hostelId, (a) => {
      setAppearance(a);
    });
  }, [hostelId]);

  const previewStyle = useMemo(
    () =>
      ({
        ["--accent-primary" as string]: appearance.accentPrimary,
        ["--accent-secondary" as string]: appearance.accentSecondary,
      }) as CSSProperties,
    [appearance.accentPrimary, appearance.accentSecondary],
  );

  function save(patch: Partial<GuestAppearance>) {
    const next = setGuestAppearance(hostelId, patch);
    setAppearance(next);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="staff-panel-grid">
      <div className="staff-admin__stack staff-panel--wide">
        <section className="staff-panel">
          <StaffHeadingWithInfo
            title="Display name"
            info="Shown when guests open the app — can differ from the official hostel name on Profile."
          />
          <div className="mt-4 staff-form-grid">
            <label className="staff-field">
              <span>Name on guest open</span>
              <input
                value={appearance.displayName}
                onChange={(e) =>
                  setAppearance((a) => ({ ...a, displayName: e.target.value }))
                }
                onBlur={() =>
                  save({
                    displayName:
                      appearance.displayName.trim() || DEFAULT_DISPLAY_NAME,
                  })
                }
              />
            </label>
          </div>
        </section>

        <section className="staff-panel">
          <StaffHeadingWithInfo
            title="Colours"
            info="Curated palettes apply primary and secondary accents together. Customise only if you need exact brand hex values."
          />
          <div className="mt-4 staff-form-grid">
            <div className="staff-field">
              <span>Colour set</span>
              <div className="staff-palette-grid">
                {COLOUR_PALETTES.map((p) => {
                  const active = appearance.paletteId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`staff-palette${active ? " staff-palette--active" : ""}`}
                      onClick={() => {
                        const next = applyPalette(hostelId, p.id);
                        setAppearance(next);
                        setAdvanced(false);
                        setSaved(true);
                        window.setTimeout(() => setSaved(false), 1800);
                      }}
                    >
                      <span className="staff-palette__swatches" aria-hidden>
                        <span style={{ background: p.primary }} />
                        <span style={{ background: p.secondary }} />
                        <span style={{ background: p.soft }} />
                      </span>
                      <span className="staff-palette__label">{p.label}</span>
                      <span className="staff-palette__desc">{p.description}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="staff-check">
              <input
                type="checkbox"
                checked={advanced}
                onChange={(e) => {
                  const on = e.target.checked;
                  setAdvanced(on);
                  if (on) save({ paletteId: "custom" });
                }}
              />
              <span>
                <strong>Customise colours</strong>
                <span className="staff-hint">
                  Advanced — tweak primary and secondary hex values.
                </span>
              </span>
            </label>

            {advanced ? (
              <div className="staff-advanced-colours">
                <label className="staff-field">
                  <span>Primary</span>
                  <div className="staff-hex-row">
                    <input
                      type="color"
                      value={appearance.accentPrimary}
                      onChange={(e) =>
                        save({
                          paletteId: "custom",
                          accentPrimary: e.target.value,
                        })
                      }
                    />
                    <input
                      value={appearance.accentPrimary}
                      onChange={(e) =>
                        setAppearance((a) => ({
                          ...a,
                          accentPrimary: e.target.value,
                        }))
                      }
                      onBlur={() => {
                        if (/^#[0-9a-fA-F]{6}$/.test(appearance.accentPrimary)) {
                          save({
                            paletteId: "custom",
                            accentPrimary: appearance.accentPrimary,
                          });
                        }
                      }}
                    />
                  </div>
                </label>
                <label className="staff-field">
                  <span>Secondary</span>
                  <div className="staff-hex-row">
                    <input
                      type="color"
                      value={appearance.accentSecondary}
                      onChange={(e) =>
                        save({
                          paletteId: "custom",
                          accentSecondary: e.target.value,
                        })
                      }
                    />
                    <input
                      value={appearance.accentSecondary}
                      onChange={(e) =>
                        setAppearance((a) => ({
                          ...a,
                          accentSecondary: e.target.value,
                        }))
                      }
                      onBlur={() => {
                        if (
                          /^#[0-9a-fA-F]{6}$/.test(appearance.accentSecondary)
                        ) {
                          save({
                            paletteId: "custom",
                            accentSecondary: appearance.accentSecondary,
                          });
                        }
                      }}
                    />
                  </div>
                </label>
              </div>
            ) : null}
          </div>
        </section>

        <section className="staff-panel">
          <StaffHeadingWithInfo
            title="Guest layout"
            info="Toggles what guests see on House and You — not a full page builder. Off hides those surfaces without deleting stay data."
          />
          <div className="mt-4 staff-form-grid">
            <div className="staff-field staff-field--toggle">
              <div>
                <span>Passport &amp; rewards</span>
                <p className="staff-hint">
                  Stay stamps and the reward entry on House / You.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appearance.bubblesEnabled}
                className={`staff-switch${appearance.bubblesEnabled ? " staff-switch--on" : ""}`}
                onClick={() =>
                  save({ bubblesEnabled: !appearance.bubblesEnabled })
                }
              >
                <span className="staff-switch__knob" />
              </button>
            </div>

            <div className="staff-field staff-field--toggle">
              <div>
                <span>Reward wheel</span>
                <p className="staff-hint">
                  Hidden on You when off. Turn on to edit prizes.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={appearance.wheelEnabled}
                className={`staff-switch${appearance.wheelEnabled ? " staff-switch--on" : ""}`}
                onClick={() => {
                  const next = !appearance.wheelEnabled;
                  save({ wheelEnabled: next });
                  setPrizesOpen(next);
                }}
              >
                <span className="staff-switch__knob" />
              </button>
            </div>
          </div>

          {appearance.wheelEnabled ? (
            <div className="staff-wheel-under mt-4">
              <button
                type="button"
                className="staff-ops__ghost staff-wheel-under__toggle"
                aria-expanded={prizesOpen}
                onClick={() => setPrizesOpen((open) => !open)}
              >
                {prizesOpen ? "Hide prizes" : "Customise prizes"}
              </button>
              {prizesOpen ? (
                <div className="staff-wheel-under__panel mt-4">
                  <p className="staff-hint mb-4">
                    Labels, colours, icons, and claim text — 4 to 8 slices.
                    Guests see these on You after they unlock the wheel.
                  </p>
                  <StaffWheelConfigForm
                    key={JSON.stringify(wheelSlices)}
                    initialSlices={wheelSlices}
                  />
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="staff-panel__footer">
            <p className="staff-hint">
              {saved
                ? "Saved for this hostel demo."
                : "Edits apply to guests instantly."}
            </p>
            <Link href="/guest" className="staff-ops__ghost">
              Open guest app →
            </Link>
          </div>
        </section>
      </div>

      <aside className="staff-panel" style={previewStyle}>
        <p className="staff-kicker">Live preview</p>
        <h3 className="staff-title">{appearance.displayName}</h3>
        <p className="staff-hint mt-2">
          Palette:{" "}
          {appearance.paletteId === "custom"
            ? "Custom colours"
            : (COLOUR_PALETTES.find((p) => p.id === appearance.paletteId)
                ?.label ?? appearance.paletteId)}
        </p>
        <div className="mt-4 flex gap-2">
          <div
            className="rounded-xl px-4 py-3 text-sm font-semibold"
            style={{ background: "var(--accent-primary)", color: "#0b2f36" }}
          >
            Primary
          </div>
          <div
            className="rounded-xl px-4 py-3 text-sm font-semibold text-white"
            style={{ background: "var(--accent-secondary)" }}
          >
            Secondary
          </div>
        </div>
        <p className="mt-4 staff-hint">
          Passport{" "}
          <strong>{appearance.bubblesEnabled ? "on" : "off"}</strong>
          {" · "}
          Wheel <strong>{appearance.wheelEnabled ? "on" : "off"}</strong>
        </p>
      </aside>
    </div>
  );
}
