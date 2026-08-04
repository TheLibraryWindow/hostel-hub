import type { Hostel } from "@/lib/types";

/** Icons staff can pick for a wheel slice. */
export const WHEEL_ICON_OPTIONS = [
  { id: "cup", label: "Cup" },
  { id: "clock", label: "Clock" },
  { id: "sticker", label: "Star" },
  { id: "pot", label: "Pot" },
  { id: "glass", label: "Glass" },
  { id: "shirt", label: "Shirt" },
  { id: "key", label: "Key" },
  { id: "ticket", label: "Ticket" },
  { id: "gift", label: "Gift" },
  { id: "bed", label: "Bed" },
] as const;

export type WheelIconId = (typeof WHEEL_ICON_OPTIONS)[number]["id"];

export type WheelSlice = {
  id: string;
  label: string;
  detail: string;
  icon: WheelIconId;
  color: string;
};

export type WheelConfig = {
  slices: WheelSlice[];
};

export const DEFAULT_WHEEL_COLORS = [
  "#f0a202",
  "#2bb8b0",
  "#1f8a72",
  "#2f8fbd",
  "#e85a3a",
  "#b4d42a",
  "#c47a12",
  "#7c5cbf",
] as const;

/** Garden demo defaults — used when hostel has no custom wheel. */
export const DEFAULT_WHEEL_SLICES: WheelSlice[] = [
  {
    id: "coffee",
    label: "Free coffee",
    detail: "One complimentary coffee at the hostel bar — show reception.",
    icon: "cup",
    color: DEFAULT_WHEEL_COLORS[0],
  },
  {
    id: "late-checkout",
    label: "+30 min exit",
    detail: "Thirty extra minutes before check-out — ask the desk.",
    icon: "clock",
    color: DEFAULT_WHEEL_COLORS[1],
  },
  {
    id: "sticker",
    label: "House sticker",
    detail: "A Garden Hostel sticker from reception.",
    icon: "sticker",
    color: DEFAULT_WHEEL_COLORS[2],
  },
  {
    id: "kitchen-slot",
    label: "Kitchen priority",
    detail: "First pick of a busy kitchen slot tonight — tell the desk.",
    icon: "pot",
    color: DEFAULT_WHEEL_COLORS[3],
  },
  {
    id: "welcome-drink",
    label: "Welcome drink",
    detail: "One soft drink or beer on the house at happy hour.",
    icon: "glass",
    color: DEFAULT_WHEEL_COLORS[4],
  },
  {
    id: "laundry-token",
    label: "Laundry token",
    detail: "One demo laundry token — claim at reception.",
    icon: "shirt",
    color: DEFAULT_WHEEL_COLORS[5],
  },
];

export const WHEEL_SLICE_MIN = 4;
export const WHEEL_SLICE_MAX = 8;

export function isWheelIconId(v: string): v is WheelIconId {
  return WHEEL_ICON_OPTIONS.some((o) => o.id === v);
}

export function resolveWheelSlices(
  hostel: Pick<Hostel, "wheelConfig"> | null | undefined,
): WheelSlice[] {
  const slices = hostel?.wheelConfig?.slices;
  if (!slices || slices.length < WHEEL_SLICE_MIN) return DEFAULT_WHEEL_SLICES;
  const normalized = normalizeWheelSlices(
    slices.map((s) => ({
      id: s.id,
      label: s.label,
      detail: s.detail,
      color: s.color,
      icon: s.icon as WheelIconId,
    })),
  );
  if (!normalized.ok) return DEFAULT_WHEEL_SLICES;
  return normalized.slices;
}

export function blankWheelSlice(index: number): WheelSlice {
  return {
    id: `prize_${Date.now().toString(36)}_${index}`,
    label: `Prize ${index + 1}`,
    detail: "Describe what the guest gets — show reception to claim.",
    icon: WHEEL_ICON_OPTIONS[index % WHEEL_ICON_OPTIONS.length].id,
    color: DEFAULT_WHEEL_COLORS[index % DEFAULT_WHEEL_COLORS.length],
  };
}

/** Normalize / validate slices from admin form. */
export function normalizeWheelSlices(
  raw: Partial<WheelSlice>[],
): { ok: true; slices: WheelSlice[] } | { ok: false; error: string } {
  if (raw.length < WHEEL_SLICE_MIN) {
    return {
      ok: false,
      error: `Add at least ${WHEEL_SLICE_MIN} prizes on the wheel.`,
    };
  }
  if (raw.length > WHEEL_SLICE_MAX) {
    return {
      ok: false,
      error: `Keep the wheel to ${WHEEL_SLICE_MAX} prizes or fewer.`,
    };
  }

  const slices: WheelSlice[] = [];
  for (let i = 0; i < raw.length; i++) {
    const row = raw[i];
    const label = String(row.label ?? "").trim();
    const detail = String(row.detail ?? "").trim();
    const color = String(row.color ?? "").trim();
    const iconRaw = String(row.icon ?? "gift");
    const id = String(row.id ?? "").trim() || `prize_${i + 1}`;
    if (label.length < 2) {
      return { ok: false, error: `Prize ${i + 1} needs a short label.` };
    }
    if (detail.length < 4) {
      return {
        ok: false,
        error: `Prize ${i + 1} needs a one-line claim detail.`,
      };
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
      return {
        ok: false,
        error: `Prize ${i + 1} needs a hex colour like #f0a202.`,
      };
    }
    if (!isWheelIconId(iconRaw)) {
      return { ok: false, error: `Prize ${i + 1} has an unknown icon.` };
    }
    slices.push({ id, label, detail, color, icon: iconRaw });
  }

  return { ok: true, slices };
}
