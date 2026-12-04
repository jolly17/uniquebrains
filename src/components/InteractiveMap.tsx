import { useEffect, useState } from "react";
import L from "leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

import LocationSearch, { type FoundLocation } from "@/components/LocationSearch";
import type { Resource } from "@/components/ResourceCard";

L.Marker.prototype.options.icon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export type MapCenter = { lat: number; lng: number; zoom?: number };
export type Bounds = { north: number; south: number; east: number; west: number };

type Props = {
  resources?: Resource[];
  mapCenter?: MapCenter;
  onMapMove?: (bounds: Bounds, center: Required<MapCenter>) => void;
  onResourceClick?: (id: string) => void;
  selectedResourceId?: string | null;
  onLocationFound?: (location: FoundLocation) => void;
  hoveredResourceId?: string | null;
  onMarkerHover?: (id: string | null) => void;
};

function ViewController({ center, zoom }: { center: MapCenter; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    if (center?.lat && center?.lng) {
      map.setView([center.lat, center.lng], zoom || 13, { animate: true, duration: 0.5 });
    }
  }, [center, zoom, map]);
  return null;
}

function MoveHandler({ onMapMove }: { onMapMove?: Props["onMapMove"] }) {
  const map = useMap();
  useEffect(() => {
    if (!onMapMove) return;
    const onEnd = () => {
      const b = map.getBounds();
      const c = map.getCenter();
      onMapMove(
        { north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest() },
        { lat: c.lat, lng: c.lng, zoom: map.getZoom() },
      );
    };
    map.on("moveend", onEnd);
    return () => {
      map.off("moveend", onEnd);
    };
  }, [map, onMapMove]);
  return null;
}

const markerIcon = (rating: number | null | undefined, active: boolean) => {
  const r = rating ?? 0;
  const color = active ? "#7c3aed" : r >= 4.5 ? "#10b981" : r >= 3.5 ? "#f59e0b" : "#6b7280";
  return L.divIcon({
    html: `<svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 0C5.6 0 0 5.6 0 12.5C0 21.9 12.5 41 12.5 41S25 21.9 25 12.5C25 5.6 19.4 0 12.5 0Z" fill="${color}" stroke="#fff" stroke-width="2"/>
      <circle cx="12.5" cy="12.5" r="6" fill="#fff"/>
    </svg>`,
    className: "border-none bg-transparent",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });
};

const TALL = "min-h-[600px] max-lg:min-h-[500px] max-md:min-h-[70vh] max-xs:min-h-[60vh]";

export default function InteractiveMap({
  resources = [],
  mapCenter = { lat: 39.8283, lng: -98.5795, zoom: 4 },
  onMapMove,
  onResourceClick,
  selectedResourceId = null,
  onLocationFound,
  hoveredResourceId = null,
  onMarkerHover,
}: Props) {
  const [ready, setReady] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);

  const hover = (id: string | null) => {
    setHovered(id);
    onMarkerHover?.(id);
  };

  return (
    <div
      role="region"
      aria-label="Interactive resource map"
      className={`relative isolate h-full w-full overflow-hidden rounded-xl bg-[#f5f5f5] max-md:rounded-lg print:min-h-[400px] print:break-inside-avoid ${TALL}`}
    >
      <div className="absolute top-4 right-4 left-4 z-[1000] max-w-[400px] rounded-xl bg-white p-4 shadow-[0_4px_12px_rgba(0,0,0,0.15)] max-lg:max-w-[calc(100%-2rem)] max-md:top-2 max-md:right-2 max-md:left-2 max-md:max-w-[calc(100%-1rem)] max-md:p-3 print:hidden [@media(hover:none)_and_(pointer:coarse)]:p-4">
        <LocationSearch
          onLocationFound={(loc) => onLocationFound?.(loc)}
          placeholder="Search for a location..."
        />
      </div>

      <div
        role="application"
        aria-label="Map view of resources"
        className={`relative h-full w-full ${TALL}`}
      >
        {!ready && (
          <div
            aria-live="polite"
            className="absolute inset-0 z-[999] flex items-center justify-center rounded-xl bg-linear-135 from-[#f2efff] to-[#ede9fe]"
          >
            <div className="text-center text-[#6b7280]">
              <div className="mb-4 inline-block size-12 animate-[spin_0.8s_linear_infinite] rounded-full border-4 border-[#e5e7eb] border-t-[#7c3aed] motion-reduce:animate-none motion-reduce:border-r-[#7c3aed]" />
              <p className="m-0 text-[1rem] font-medium">Loading map...</p>
            </div>
          </div>
        )}

        <div role="status" aria-live="polite" className="sr-only">
          Use arrow keys to pan the map. Use plus and minus keys to zoom. Tab to navigate between
          markers.
        </div>

        <MapContainer
          center={[mapCenter.lat, mapCenter.lng]}
          zoom={mapCenter.zoom}
          whenReady={() => setReady(true)}
          scrollWheelZoom
          zoomControl
          attributionControl
          keyboard
          keyboardPanDelta={80}
          className="z-[1] h-full min-h-[600px] w-full rounded-xl max-lg:min-h-[500px] max-md:rounded-lg max-xs:min-h-[350px]"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <ViewController center={mapCenter} zoom={mapCenter.zoom} />
          <MoveHandler onMapMove={onMapMove} />

          {resources.length > 0 && (
            <MarkerClusterGroup
              chunkedLoading
              maxClusterRadius={50}
              spiderfyOnMaxZoom
              showCoverageOnHover={false}
              zoomToBoundsOnClick
            >
              {resources.map((r) => {
                if (!r.coordinates?.lat || !r.coordinates?.lng) return null;
                const active =
                  selectedResourceId === r.id || hovered === r.id || hoveredResourceId === r.id;
                return (
                  <Marker
                    key={r.id}
                    position={[r.coordinates.lat, r.coordinates.lng]}
                    icon={markerIcon(r.rating, active)}
                    eventHandlers={{
                      click: () => onResourceClick?.(r.id),
                      mouseover: () => hover(r.id),
                      mouseout: () => hover(null),
                    }}
                  >
                    <Popup>
                      <div className="min-w-[200px] p-2 max-xs:min-w-[180px]">
                        <h4 className="m-0 mb-2 text-[1rem] leading-[1.3] text-[#1f2937] max-xs:text-[0.95rem]">
                          {r.name}
                        </h4>
                        {!!r.rating && (
                          <div className="mb-2 flex items-center gap-1 text-[0.9rem] font-semibold text-[#f59e0b] max-xs:text-[0.85rem]">
                            ⭐ {r.rating} ({r.reviewCount || 0} reviews)
                          </div>
                        )}
                        {r.address && (
                          <p className="my-2 text-[0.85rem] leading-[1.4] text-[#6b7280] max-xs:text-[0.8rem]">
                            {r.address}
                          </p>
                        )}
                        {r.verified && (
                          <span className="mt-2 inline-block rounded-sm bg-[#10b981] px-2 py-1 text-[0.75rem] font-semibold text-white">
                            ✓ Verified
                          </span>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MarkerClusterGroup>
          )}
        </MapContainer>
      </div>

      {ready && resources.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none absolute bottom-4 left-1/2 z-[1000] -translate-x-1/2 rounded-[20px] bg-white px-4 py-2 text-[0.9rem] font-medium text-[#374151] shadow-[0_2px_8px_rgba(0,0,0,0.15)] max-md:bottom-3 max-md:px-[0.85rem] max-md:py-[0.4rem] max-md:text-[0.85rem] print:hidden"
        >
          {resources.length} resource{resources.length !== 1 ? "s" : ""} in view
        </div>
      )}
    </div>
  );
}
