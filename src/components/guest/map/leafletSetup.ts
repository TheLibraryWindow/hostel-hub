import L from "leaflet";
import "leaflet/dist/leaflet.css";

let configured = false;

/** One-time Leaflet default-icon cleanup (we use divIcons only). */
export function ensureLeafletSetup() {
  if (configured || typeof window === "undefined") return;
  configured = true;
  delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })
    ._getIconUrl;
  L.Icon.Default.mergeOptions({
    iconUrl: "",
    iconRetinaUrl: "",
    shadowUrl: "",
  });
}
