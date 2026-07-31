import type { HouseInfoIconId } from "@/lib/types";

const ICON_LABELS: Record<HouseInfoIconId, string> = {
  kitchen: "Kitchen",
  cinema: "Cinema",
  laundry: "Laundry",
  courtyard: "Courtyard",
  wifi: "Wi-Fi",
  luggage: "Luggage",
  safety: "Safety",
  quiet: "Quiet hours",
  bathroom: "Bathroom",
  general: "General",
};

export const HOUSE_INFO_ICON_OPTIONS: {
  id: HouseInfoIconId;
  label: string;
}[] = (Object.keys(ICON_LABELS) as HouseInfoIconId[]).map((id) => ({
  id,
  label: ICON_LABELS[id],
}));

export function houseInfoIconLabel(id: HouseInfoIconId): string {
  return ICON_LABELS[id] ?? "General";
}

type IconProps = {
  iconId: HouseInfoIconId;
  className?: string;
  title?: string;
};

const svgProps = {
  width: 24,
  height: 24,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
};

function IconSvg({ iconId }: { iconId: HouseInfoIconId }) {
  switch (iconId) {
    case "kitchen":
      return (
        <svg {...svgProps}>
          <path d="M5 3v8a2 2 0 0 0 2 2h1v8" />
          <path d="M8 5h.01M8 8h.01" />
          <path d="M14 21V10h5a2 2 0 0 1 2 2v9" />
          <path d="M14 14h7" />
        </svg>
      );
    case "cinema":
      return (
        <svg {...svgProps}>
          <rect x="3" y="6" width="18" height="12" rx="1.5" />
          <path d="M10 10.5 15 12l-5 1.5v-3Z" fill="currentColor" stroke="none" />
          <path d="M7 20h10M9 3h6" />
        </svg>
      );
    case "laundry":
      return (
        <svg {...svgProps}>
          <rect x="4" y="3" width="16" height="18" rx="2" />
          <circle cx="12" cy="13" r="4.5" />
          <circle cx="12" cy="13" r="2" />
          <path d="M8 6.5h2M14 6.5h2" />
        </svg>
      );
    case "courtyard":
      return (
        <svg {...svgProps}>
          <path d="M4 20h16" />
          <path d="M6 20V11l6-5 6 5v9" />
          <path d="M10 20v-5h4v5" />
          <path d="M9 9.5c.8-1.6 2-2.5 3-2.5s2.2.9 3 2.5" />
        </svg>
      );
    case "wifi":
      return (
        <svg {...svgProps}>
          <path d="M5 9.5a10 10 0 0 1 14 0" />
          <path d="M7.8 12.5a6.2 6.2 0 0 1 8.4 0" />
          <path d="M10.5 15.4a2.6 2.6 0 0 1 3 0" />
          <circle cx="12" cy="18.2" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "luggage":
      return (
        <svg {...svgProps}>
          <rect x="5" y="7" width="14" height="12" rx="1.5" />
          <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7" />
          <path d="M5 12h14M8 19v1.5M16 19v1.5" />
        </svg>
      );
    case "safety":
      return (
        <svg {...svgProps}>
          <path d="M12 3 5 6.5v5.2c0 4.2 2.9 7.2 7 8.3 4.1-1.1 7-4.1 7-8.3V6.5L12 3Z" />
          <path d="M12 11v3.5M12 8.2h.01" />
        </svg>
      );
    case "quiet":
      return (
        <svg {...svgProps}>
          <path d="M4 10.5v3h3l4 3.5V7L7 10.5H4Z" />
          <path d="M15 9.2a3.2 3.2 0 0 1 0 5.6" />
          <path d="M17.2 7a5.6 5.6 0 0 1 0 10" />
          <path d="M3 3l18 18" />
        </svg>
      );
    case "bathroom":
      return (
        <svg {...svgProps}>
          <path d="M6 10V5.5A1.5 1.5 0 0 1 7.5 4H9" />
          <path d="M4 14h16v1.5A4.5 4.5 0 0 1 15.5 20h-7A4.5 4.5 0 0 1 4 15.5V14Z" />
          <path d="M7 14V11h10v3" />
        </svg>
      );
    case "general":
    default:
      return (
        <svg {...svgProps}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5.5M12 8h.01" />
        </svg>
      );
  }
}

export function HouseInfoIcon({ iconId, className, title }: IconProps) {
  return (
    <span className={className} title={title ?? ICON_LABELS[iconId]} role="img" aria-label={ICON_LABELS[iconId]}>
      <IconSvg iconId={iconId} />
    </span>
  );
}
