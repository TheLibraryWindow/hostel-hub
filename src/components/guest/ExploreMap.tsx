"use client";

import { useEffect, useMemo } from "react";
import {
  AttributionControl,
  MapContainer,
  Marker,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import type { Hostel, Recommendation } from "@/lib/types";
import {
  CARTO_VOYAGER_ATTR,
  CARTO_VOYAGER_URL,
  guestMapPinIcon,
} from "@/components/guest/map/guestMapMarkers";
import { ensureLeafletSetup } from "@/components/guest/map/leafletSetup";

ensureLeafletSetup();

type ExploreMapProps = {
  hostel: Hostel;
  places: Recommendation[];
  selectedPlaceId: string | null;
  onSelectPlace: (placeId: string | null) => void;
  className?: string;
  /** Extra bottom padding when a mobile sheet is open. */
  bottomPadPx?: number;
};

function fitExplore(
  map: L.Map,
  hostel: Hostel,
  places: Recommendation[],
  bottomPadPx: number,
) {
  const hostelLatLng = L.latLng(hostel.latitude, hostel.longitude);
  const size = map.getSize();
  if (size.x === 0 || size.y === 0) return;

  if (places.length === 0) {
    map.setView(hostelLatLng, 15, { animate: false });
    return;
  }

  const bounds = L.latLngBounds([
    hostelLatLng,
    ...places.map((p) => L.latLng(p.latitude, p.longitude)),
  ]);

  const isWide = size.x >= 1024;
  map.fitBounds(bounds, {
    paddingTopLeft: L.point(isWide ? 48 : 28, isWide ? 72 : 88),
    paddingBottomRight: L.point(
      isWide ? Math.max(360, Math.round(size.x * 0.28)) : 28,
      Math.max(bottomPadPx + 48, isWide ? 64 : Math.round(size.y * 0.18)),
    ),
    maxZoom: 15,
    animate: false,
  });
}

function MapController({
  hostel,
  places,
  selectedPlaceId,
  bottomPadPx,
}: {
  hostel: Hostel;
  places: Recommendation[];
  selectedPlaceId: string | null;
  bottomPadPx: number;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map, places.length, selectedPlaceId, bottomPadPx]);

  useEffect(() => {
    if (selectedPlaceId) {
      const selected = places.find((p) => p.id === selectedPlaceId);
      if (selected) {
        const isWide = map.getSize().x >= 1024;
        const offsetX = isWide ? -Math.round(map.getSize().x * 0.12) : 0;
        const offsetY = isWide ? 0 : Math.round(bottomPadPx * 0.28);
        map.flyTo(
          [selected.latitude, selected.longitude],
          Math.max(map.getZoom(), 15),
          { duration: 0.55 },
        );
        // Nudge so the detail panel does not cover the pin.
        window.setTimeout(() => {
          map.panBy([offsetX, offsetY], { animate: true, duration: 0.35 });
        }, 520);
        return;
      }
    }

    const run = () => fitExplore(map, hostel, places, bottomPadPx);
    map.whenReady(() => {
      requestAnimationFrame(run);
    });
  }, [map, hostel, places, selectedPlaceId, bottomPadPx]);

  return null;
}

export function ExploreMap({
  hostel,
  places,
  selectedPlaceId,
  onSelectPlace,
  className = "",
  bottomPadPx = 0,
}: ExploreMapProps) {
  const hostelIcon = useMemo(() => guestMapPinIcon("hostel"), []);
  const placeIcon = useMemo(() => guestMapPinIcon("place"), []);
  const selectedIcon = useMemo(() => guestMapPinIcon("selected"), []);

  const center: [number, number] = [hostel.latitude, hostel.longitude];

  return (
    <div className={`guest-map explore-map ${className}`}>
      <div className="guest-map__frame" aria-hidden />
      <div className="guest-map__legend" aria-hidden>
        <span className="guest-map__legend-item">
          <span className="guest-map__legend-swatch guest-map__legend-swatch--hostel" />
          Hostel
        </span>
        <span className="guest-map__legend-item">
          <span className="guest-map__legend-swatch guest-map__legend-swatch--place" />
          Place
        </span>
      </div>
      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom
        touchZoom
        dragging
        doubleClickZoom
        className="guest-map__leaflet h-full w-full"
        zoomControl={false}
        attributionControl={false}
      >
        <TileLayer
          attribution={CARTO_VOYAGER_ATTR}
          url={CARTO_VOYAGER_URL}
          subdomains="abcd"
          maxZoom={19}
        />
        <ZoomControl position="bottomright" />
        <AttributionControl position="bottomleft" prefix={false} />
        <MapController
          hostel={hostel}
          places={places}
          selectedPlaceId={selectedPlaceId}
          bottomPadPx={bottomPadPx}
        />
        <Marker
          position={[hostel.latitude, hostel.longitude]}
          icon={hostelIcon}
          zIndexOffset={1000}
        />
        {places.map((place) => (
          <Marker
            key={place.id}
            position={[place.latitude, place.longitude]}
            icon={
              selectedPlaceId === place.id ? selectedIcon : placeIcon
            }
            zIndexOffset={selectedPlaceId === place.id ? 900 : 0}
            eventHandlers={{
              click: () => onSelectPlace(place.id),
            }}
          />
        ))}
      </MapContainer>
    </div>
  );
}
