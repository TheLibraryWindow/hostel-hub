import L from "leaflet";

export type GuestMapPinKind = "hostel" | "place" | "event" | "selected";

/** Branded map pin used by Events and Explore maps. */
export function guestMapPinIcon(kind: GuestMapPinKind) {
  const glyph =
    kind === "hostel"
      ? `<svg class="guest-map-pin__svg" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 1.5 1.75 6.4v7.1h4.1V10h4.3v3.5h4.1V6.4L8 1.5Z"/></svg>`
      : `<span class="guest-map-pin__dot"></span>`;

  const toneClass =
    kind === "hostel"
      ? "guest-map-pin--hostel"
      : kind === "selected"
        ? "guest-map-pin--selected"
        : kind === "event"
          ? "guest-map-pin--event"
          : "guest-map-pin--place";

  const className = ["guest-map-pin", toneClass].filter(Boolean).join(" ");

  const size = kind === "hostel" ? 36 : kind === "selected" ? 34 : 26;
  const anchorY = size;
  const anchorX = size / 2;

  return L.divIcon({
    className: "guest-map-pin-wrap",
    html: `<span class="${className}" aria-hidden="true">${
      kind === "hostel"
        ? `<span class="guest-map-pin__halo"></span>`
        : kind === "selected"
          ? `<span class="guest-map-pin__ring"></span>`
          : ""
    }<span class="guest-map-pin__face">${glyph}</span></span>`,
    iconSize: [size, size],
    iconAnchor: [anchorX, anchorY],
    popupAnchor: [0, -(size - 4)],
  });
}

export const CARTO_VOYAGER_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";

export const CARTO_VOYAGER_ATTR =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> · <a href="https://carto.com/attributions">CARTO</a>';
