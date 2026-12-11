import { useEffect, useState } from "react";
import L from "leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

import LocationSearch, { type FoundLocation } from "@/components/LocationSearch";
import type { Resource } from "@/components/ResourceCard";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { CARD } from "@/lib/styles";
import { cn } from "@/lib/utils";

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

// pins read the theme vars, so calm and dark recolour them
const markerIcon = (active: boolean) => {
  return L.divIcon({
    html: `<svg width="25" height="41" viewBox="0 0 25 41" xmlns="http://www.w3.org/2000/svg">
      <path d="M12.5 0C5.6 0 0 5.6 0 12.5C0 21.9 12.5 41 12.5 41S25 21.9 25 12.5C25 5.6 19.4 0 12.5 0Z" fill="var(${active ? "--foreground" : "--care"})" stroke="var(--edge)" stroke-width="2"/>
      <circle cx="12.5" cy="12.5" r="6" fill="var(--card)"/>
    </svg>`,
    className: "border-none bg-transparent",
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
  });
};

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
      className={cn(
        CARD,
        "relative isolate h-full min-h-[420px] w-full overflow-hidden rounded-2xl print:break-inside-avoid",
        POPUP,
      )}
    >
      <div className="absolute top-4 right-4 left-4 z-[1000] max-w-sm rounded-2xl border-2 border-edge bg-card p-3 print:hidden">
        <LocationSearch
          onLocationFound={(loc) => onLocationFound?.(loc)}
          placeholder="Search for a location..."
        />
      </div>

      <div
        role="application"
        aria-label="Map view of resources"
        className="relative h-full min-h-[420px] w-full"
      >
        {!ready && (
          <>
            <p role="status" className="sr-only">
              Loading map...
            </p>
            <Skeleton aria-hidden="true" className="absolute inset-0 z-[999]" />
          </>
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
          className="z-[1] h-full min-h-[420px] w-full"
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
                    icon={markerIcon(active)}
                    eventHandlers={{
                      click: () => onResourceClick?.(r.id),
                      mouseover: () => hover(r.id),
                      mouseout: () => hover(null),
                    }}
                  >
                    <Popup>
                      <div className="flex min-w-48 flex-col gap-1">
                        <h4 className="text-base leading-tight font-bold">{r.name}</h4>
                        {!!r.rating && (
                          <p className="text-base font-bold">
                            ⭐ {r.rating} ({r.reviewCount || 0} reviews)
                          </p>
                        )}
                        {r.address && <p className="text-sm text-muted-foreground">{r.address}</p>}
                        {r.verified && <Badge className="w-fit">✓ Verified</Badge>}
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
          className="pointer-events-none absolute bottom-4 left-1/2 z-[1000] -translate-x-1/2 rounded-full border-2 border-edge bg-card px-4 py-1.5 text-base font-bold print:hidden"
        >
          {resources.length} resource{resources.length !== 1 ? "s" : ""} in view
        </div>
      )}
    </div>
  );
}

// leaflet's popup is white by default, point it at the theme
const POPUP =
  "[&_.leaflet-popup-content-wrapper]:rounded-2xl [&_.leaflet-popup-content-wrapper]:border-2 [&_.leaflet-popup-content-wrapper]:border-edge [&_.leaflet-popup-content-wrapper]:bg-card [&_.leaflet-popup-content-wrapper]:text-card-foreground [&_.leaflet-popup-tip]:bg-card";
