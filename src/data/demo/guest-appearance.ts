/** Hostel-scoped guest app appearance (demo, localStorage). */

export type ColourPaletteId =
  | "arrival-signal"
  | "harbour-blue"
  | "courtyard-jade"
  | "sunset-coral"
  | "midnight-ink"
  | "custom";

export type ColourPalette = {
  id: Exclude<ColourPaletteId, "custom">;
  label: string;
  description: string;
  primary: string;
  secondary: string;
  soft: string;
};

export const COLOUR_PALETTES: ColourPalette[] = [
  {
    id: "arrival-signal",
    label: "Arrival Signal",
    description: "Marigold accent on cool mist — HostelHub default.",
    primary: "#f0a202",
    secondary: "#1f8a72",
    soft: "#fde9b8",
  },
  {
    id: "harbour-blue",
    label: "Harbour Blue",
    description: "Clear ops blue with sea-glass secondary.",
    primary: "#2563eb",
    secondary: "#0e7490",
    soft: "#dbeafe",
  },
  {
    id: "courtyard-jade",
    label: "Courtyard Jade",
    description: "Leafy greens for a calm house feel.",
    primary: "#1f8a72",
    secondary: "#0b2f36",
    soft: "#d5efe7",
  },
  {
    id: "sunset-coral",
    label: "Sunset Coral",
    description: "Warm social energy for lively hostels.",
    primary: "#e85a3a",
    secondary: "#f0a202",
    soft: "#fde8e2",
  },
  {
    id: "midnight-ink",
    label: "Midnight Ink",
    description: "Deep teal ink with a marigold spark.",
    primary: "#0b2f36",
    secondary: "#f0a202",
    soft: "#dceaf0",
  },
];

export type GuestAppearance = {
  hostelId: string;
  displayName: string;
  paletteId: ColourPaletteId;
  accentPrimary: string;
  accentSecondary: string;
  bubblesEnabled: boolean; // storage key — passport & rewards visible on guest
  wheelEnabled: boolean;
};

export const DEFAULT_ACCENT = COLOUR_PALETTES[0]!.primary;
export const DEFAULT_SECONDARY = COLOUR_PALETTES[0]!.secondary;
export const DEFAULT_DISPLAY_NAME = "The Garden Hostel";
export const DEFAULT_PALETTE: ColourPaletteId = "arrival-signal";

const EVENT = "hh-guest-appearance";
const STORAGE_KEY = "hh_guest_appearance_v2";

function key(hostelId: string) {
  return `${STORAGE_KEY}_${hostelId}`;
}

export function paletteById(id: ColourPaletteId): ColourPalette | undefined {
  if (id === "custom") return undefined;
  return COLOUR_PALETTES.find((p) => p.id === id);
}

export function defaultAppearance(hostelId: string): GuestAppearance {
  const base = COLOUR_PALETTES[0]!;
  return {
    hostelId,
    displayName: DEFAULT_DISPLAY_NAME,
    paletteId: DEFAULT_PALETTE,
    accentPrimary: base.primary,
    accentSecondary: base.secondary,
    bubblesEnabled: true,
    wheelEnabled: true,
  };
}

function migrateLegacy(hostelId: string): GuestAppearance | null {
  if (typeof window === "undefined") return null;
  try {
    const legacy = window.localStorage.getItem(
      `hh_guest_appearance_v1_${hostelId}`,
    );
    if (!legacy) return null;
    const parsed = JSON.parse(legacy) as Partial<GuestAppearance> & {
      accentPrimary?: string;
    };
    const match = COLOUR_PALETTES.find(
      (p) => p.primary === parsed.accentPrimary,
    );
    return {
      ...defaultAppearance(hostelId),
      displayName:
        typeof parsed.displayName === "string" && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : DEFAULT_DISPLAY_NAME,
      paletteId: match?.id ?? "custom",
      accentPrimary:
        typeof parsed.accentPrimary === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.accentPrimary)
          ? parsed.accentPrimary
          : DEFAULT_ACCENT,
      accentSecondary: match?.secondary ?? DEFAULT_SECONDARY,
      bubblesEnabled:
        typeof parsed.bubblesEnabled === "boolean"
          ? parsed.bubblesEnabled
          : true,
      wheelEnabled: true,
    };
  } catch {
    return null;
  }
}

export function getGuestAppearance(hostelId: string): GuestAppearance {
  if (typeof window === "undefined") return defaultAppearance(hostelId);
  try {
    const raw = window.localStorage.getItem(key(hostelId));
    if (!raw) {
      const migrated = migrateLegacy(hostelId);
      if (migrated) {
        window.localStorage.setItem(key(hostelId), JSON.stringify(migrated));
        return migrated;
      }
      return defaultAppearance(hostelId);
    }
    const parsed = JSON.parse(raw) as Partial<GuestAppearance>;
    const paletteId = (parsed.paletteId ?? DEFAULT_PALETTE) as ColourPaletteId;
    const palette = paletteById(paletteId === "custom" ? "arrival-signal" : paletteId);
    return {
      ...defaultAppearance(hostelId),
      ...parsed,
      hostelId,
      displayName:
        typeof parsed.displayName === "string" && parsed.displayName.trim()
          ? parsed.displayName.trim()
          : DEFAULT_DISPLAY_NAME,
      paletteId,
      accentPrimary:
        typeof parsed.accentPrimary === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.accentPrimary)
          ? parsed.accentPrimary
          : (palette?.primary ?? DEFAULT_ACCENT),
      accentSecondary:
        typeof parsed.accentSecondary === "string" &&
        /^#[0-9a-fA-F]{6}$/.test(parsed.accentSecondary)
          ? parsed.accentSecondary
          : (palette?.secondary ?? DEFAULT_SECONDARY),
      bubblesEnabled:
        typeof parsed.bubblesEnabled === "boolean"
          ? parsed.bubblesEnabled
          : true,
      wheelEnabled:
        typeof parsed.wheelEnabled === "boolean" ? parsed.wheelEnabled : true,
    };
  } catch {
    return defaultAppearance(hostelId);
  }
}

export function setGuestAppearance(
  hostelId: string,
  patch: Partial<Omit<GuestAppearance, "hostelId">>,
): GuestAppearance {
  const next = { ...getGuestAppearance(hostelId), ...patch, hostelId };
  window.localStorage.setItem(key(hostelId), JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  return next;
}

export function applyPalette(
  hostelId: string,
  paletteId: Exclude<ColourPaletteId, "custom">,
): GuestAppearance {
  const palette = paletteById(paletteId)!;
  return setGuestAppearance(hostelId, {
    paletteId,
    accentPrimary: palette.primary,
    accentSecondary: palette.secondary,
  });
}

export function subscribeGuestAppearance(
  hostelId: string,
  cb: (a: GuestAppearance) => void,
): () => void {
  const onCustom = (e: Event) => {
    const detail = (e as CustomEvent<GuestAppearance>).detail;
    if (detail?.hostelId === hostelId) cb(detail);
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === key(hostelId) || e.key === `hh_guest_appearance_v1_${hostelId}`) {
      cb(getGuestAppearance(hostelId));
    }
  };
  window.addEventListener(EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/** Derive CSS tokens from primary (+ optional secondary). */
export function accentTokens(
  primary: string,
  secondary?: string,
): Record<string, string> {
  const r = parseInt(primary.slice(1, 3), 16);
  const g = parseInt(primary.slice(3, 5), 16);
  const b = parseInt(primary.slice(5, 7), 16);
  const hover = `#${[r, g, b]
    .map((c) => Math.max(0, Math.round(c * 0.88)).toString(16).padStart(2, "0"))
    .join("")}`;
  const soft = `rgba(${r}, ${g}, ${b}, 0.22)`;
  const sec = secondary ?? DEFAULT_SECONDARY;
  return {
    "--accent-primary": primary,
    "--accent-primary-hover": hover,
    "--accent-primary-soft": soft,
    "--accent-secondary": sec,
    "--focus-ring": primary,
  };
}
