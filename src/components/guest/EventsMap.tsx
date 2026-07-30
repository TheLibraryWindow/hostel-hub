"use client";

import { useEffect, useMemo } from "react";
import {
  AttributionControl,
  MapContainer,
  Marker,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import type { Hostel, HostelEvent } from "@/lib/types";
import { formatDayTime, formatPrice } from "@/lib/guest";
import {
  CARTO_VOYAGER_ATTR,
  CARTO_VOYAGER_URL,
  guestMapPinIcon,
} from "@/components/guest/map/guestMapMarkers";
import { ensureLeafletSetup } from "@/components/guest/map/leafletSetup";

ensureLeafletSetup();

type EventsMapProps = {
  hostel: Hostel;
  events: HostelEvent[];
  selectedEventId: string | null;
  onSelectEvent: (eventId: string) => void;
  className?: string;
};

/** Fit all markers, then bias so the hostel sits in the upper third of the frame. */
function fitHostelHigh(
  map: L.Map,
  hostel: Hostel,
  events: HostelEvent[],
) {
  const hostelLatLng = L.latLng(hostel.latitude, hostel.longitude);
  const size = map.getSize();
  if (size.x === 0 || size.y === 0) return;

  const hostelTopRatio = 0.28;

  if (events.length === 0) {
    map.setView(hostelLatLng, 14, { animate: false });
    const pt = map.latLngToContainerPoint(hostelLatLng);
    const targetY = size.y * hostelTopRatio;
    map.panBy([0, pt.y - targetY], { animate: false });
    return;
  }

  const bounds = L.latLngBounds([
    hostelLatLng,
    ...events.map((e) => L.latLng(e.latitude, e.longitude)),
  ]);

  // Extra bottom padding pushes the fitted cluster toward the top of the viewport.
  map.fitBounds(bounds, {
    paddingTopLeft: L.point(28, 36),
    paddingBottomRight: L.point(28, Math.max(80, Math.round(size.y * 0.42))),
    maxZoom: 15,
    animate: false,
  });

  // Fine-tune: bring hostel into the top third when it's still too low.
  const pt = map.latLngToContainerPoint(hostelLatLng);
  const targetY = size.y * hostelTopRatio;
  if (pt.y > targetY + 8) {
    map.panBy([0, pt.y - targetY], { animate: false });
  }
}

function MapController({
  hostel,
  events,
  selectedEventId,
}: {
  hostel: Hostel;
  events: HostelEvent[];
  selectedEventId: string | null;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map, events.length, selectedEventId]);

  useEffect(() => {
    if (selectedEventId) {
      const selected = events.find((e) => e.id === selectedEventId);
      if (selected) {
        map.flyTo([selected.latitude, selected.longitude], 15, {
          duration: 0.65,
        });
        return;
      }
    }

    // Defer until layout has a real size (dynamic import / height toggle).
    const run = () => fitHostelHigh(map, hostel, events);
    map.whenReady(() => {
      requestAnimationFrame(run);
    });
  }, [map, hostel, events, selectedEventId]);

  return null;
}

export function EventsMap({
  hostel,
  events,
  selectedEventId,
  onSelectEvent,
  className = "",
}: EventsMapProps) {
  const hostelIcon = useMemo(() => guestMapPinIcon("hostel"), []);
  const eventIcon = useMemo(() => guestMapPinIcon("event"), []);
  const selectedIcon = useMemo(() => guestMapPinIcon("selected"), []);

  const center: [number, number] = [hostel.latitude, hostel.longitude];

  return (
    <div className={`guest-map events-map ${className}`}>
      <div className="guest-map__frame" aria-hidden />
      <div className="guest-map__legend" aria-hidden>
        <span className="guest-map__legend-item">
          <span className="guest-map__legend-swatch guest-map__legend-swatch--hostel" />
          Hostel
        </span>
        <span className="guest-map__legend-item">
          <span className="guest-map__legend-swatch guest-map__legend-swatch--event" />
          Event
        </span>
      </div>
      <MapContainer
        center={center}
        zoom={14}
        scrollWheelZoom={false}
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
          events={events}
          selectedEventId={selectedEventId}
        />
        <Marker
          position={[hostel.latitude, hostel.longitude]}
          icon={hostelIcon}
          zIndexOffset={1000}
          eventHandlers={{
            click: () => {
              /* hostel pin is informational */
            },
          }}
        >
          <Popup className="guest-map-popup">
            <p className="guest-map-popup__label">Your hostel</p>
            <p className="guest-map-popup__title">{hostel.name}</p>
            <p className="guest-map-popup__meta">
              {hostel.neighbourhood}, {hostel.city}
            </p>
          </Popup>
        </Marker>
        {events.map((event) => (
          <Marker
            key={event.id}
            position={[event.latitude, event.longitude]}
            icon={
              selectedEventId === event.id ? selectedIcon : eventIcon
            }
            zIndexOffset={selectedEventId === event.id ? 900 : 0}
            eventHandlers={{
              click: () => onSelectEvent(event.id),
            }}
          >
            <Popup className="guest-map-popup">
              <p className="guest-map-popup__label">
                {formatDayTime(event.startsAt)}
              </p>
              <p className="guest-map-popup__title">{event.title}</p>
              <p className="guest-map-popup__meta">
                {formatPrice(event.price, event.currency)} · {event.location}
              </p>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
