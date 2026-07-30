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
import type { Hostel, HostelEvent, Recommendation } from "@/lib/types";
import {
  CARTO_VOYAGER_ATTR,
  CARTO_VOYAGER_URL,
  guestMapPinIcon,
} from "@/components/guest/map/guestMapMarkers";
import { ensureLeafletSetup } from "@/components/guest/map/leafletSetup";

ensureLeafletSetup();

export type OutSelection =
  | { kind: "place"; id: string }
  | { kind: "event"; id: string }
  | null;

type OutMapProps = {
  hostel: Hostel;
  places: Recommendation[];
  events: HostelEvent[];
  selection: OutSelection;
  onSelect: (next: OutSelection) => void;
  className?: string;
  bottomPadPx?: number;
  showPlaces: boolean;
  showEvents: boolean;
};

function fitOut(
  map: L.Map,
  hostel: Hostel,
  places: Recommendation[],
  events: HostelEvent[],
  bottomPadPx: number,
) {
  const hostelLatLng = L.latLng(hostel.latitude, hostel.longitude);
  const size = map.getSize();
  if (size.x === 0 || size.y === 0) return;

  const points: L.LatLngExpression[] = [hostelLatLng];
  for (const p of places) points.push([p.latitude, p.longitude]);
  for (const e of events) points.push([e.latitude, e.longitude]);

  if (points.length === 1) {
    map.setView(hostelLatLng, 15, { animate: false });
    return;
  }

  const bounds = L.latLngBounds(points);
  const isWide = size.x >= 1024;
  map.fitBounds(bounds, {
    paddingTopLeft: L.point(isWide ? 48 : 28, isWide ? 88 : 108),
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
  events,
  selection,
  bottomPadPx,
}: {
  hostel: Hostel;
  places: Recommendation[];
  events: HostelEvent[];
  selection: OutSelection;
  bottomPadPx: number;
}) {
  const map = useMap();

  useEffect(() => {
    const container = map.getContainer();
    const refresh = () => {
      map.invalidateSize({ animate: false });
      const size = map.getSize();
      if (size.x > 0 && size.y > 0) {
        fitOut(map, hostel, places, events, bottomPadPx);
      }
    };

    refresh();
    const t1 = window.setTimeout(refresh, 80);
    const t2 = window.setTimeout(refresh, 320);
    const ro = new ResizeObserver(() => refresh());
    ro.observe(container);
    if (container.parentElement) ro.observe(container.parentElement);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro.disconnect();
    };
  }, [map, hostel, places, events, bottomPadPx]);

  useEffect(() => {
    if (selection?.kind === "place") {
      const selected = places.find((p) => p.id === selection.id);
      if (selected) {
        const isWide = map.getSize().x >= 1024;
        const offsetX = isWide ? -Math.round(map.getSize().x * 0.12) : 0;
        const offsetY = isWide ? 0 : Math.round(bottomPadPx * 0.28);
        map.flyTo(
          [selected.latitude, selected.longitude],
          Math.max(map.getZoom(), 15),
          { duration: 0.55 },
        );
        window.setTimeout(() => {
          map.panBy([offsetX, offsetY], { animate: true, duration: 0.35 });
        }, 520);
        return;
      }
    }

    if (selection?.kind === "event") {
      const selected = events.find((e) => e.id === selection.id);
      if (selected) {
        const isWide = map.getSize().x >= 1024;
        const offsetX = isWide ? -Math.round(map.getSize().x * 0.12) : 0;
        const offsetY = isWide ? 0 : Math.round(bottomPadPx * 0.28);
        map.flyTo(
          [selected.latitude, selected.longitude],
          Math.max(map.getZoom(), 15),
          { duration: 0.55 },
        );
        window.setTimeout(() => {
          map.panBy([offsetX, offsetY], { animate: true, duration: 0.35 });
        }, 520);
      }
    }
  }, [map, places, events, selection, bottomPadPx]);

  return null;
}

export function OutMap({
  hostel,
  places,
  events,
  selection,
  onSelect,
  className = "",
  bottomPadPx = 0,
  showPlaces,
  showEvents,
}: OutMapProps) {
  const hostelIcon = useMemo(() => guestMapPinIcon("hostel"), []);
  const placeIcon = useMemo(() => guestMapPinIcon("place"), []);
  const eventIcon = useMemo(() => guestMapPinIcon("event"), []);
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
        {showPlaces ? (
          <span className="guest-map__legend-item">
            <span className="guest-map__legend-swatch guest-map__legend-swatch--place" />
            Place
          </span>
        ) : null}
        {showEvents ? (
          <span className="guest-map__legend-item">
            <span className="guest-map__legend-swatch guest-map__legend-swatch--event" />
            Event
          </span>
        ) : null}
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
          places={showPlaces ? places : []}
          events={showEvents ? events : []}
          selection={selection}
          bottomPadPx={bottomPadPx}
        />
        <Marker
          position={[hostel.latitude, hostel.longitude]}
          icon={hostelIcon}
          zIndexOffset={1000}
        />
        {showPlaces
          ? places.map((place) => (
              <Marker
                key={`place-${place.id}`}
                position={[place.latitude, place.longitude]}
                icon={
                  selection?.kind === "place" && selection.id === place.id
                    ? selectedIcon
                    : placeIcon
                }
                zIndexOffset={
                  selection?.kind === "place" && selection.id === place.id
                    ? 900
                    : 0
                }
                eventHandlers={{
                  click: () =>
                    onSelect(
                      selection?.kind === "place" && selection.id === place.id
                        ? null
                        : { kind: "place", id: place.id },
                    ),
                }}
              />
            ))
          : null}
        {showEvents
          ? events.map((event) => (
              <Marker
                key={`event-${event.id}`}
                position={[event.latitude, event.longitude]}
                icon={
                  selection?.kind === "event" && selection.id === event.id
                    ? selectedIcon
                    : eventIcon
                }
                zIndexOffset={
                  selection?.kind === "event" && selection.id === event.id
                    ? 900
                    : 100
                }
                eventHandlers={{
                  click: () =>
                    onSelect(
                      selection?.kind === "event" && selection.id === event.id
                        ? null
                        : { kind: "event", id: event.id },
                    ),
                }}
              />
            ))
          : null}
      </MapContainer>
    </div>
  );
}
