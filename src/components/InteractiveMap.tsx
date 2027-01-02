import { useEffect, useMemo, useState, type ComponentProps } from "react";
import L from "leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import MarkerClusterGroup from "react-leaflet-cluster";

import LocationSearch, { type FoundLocation } from "@/components/LocationSearch";
import type { Resource } from "@/components/ResourceCard";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "cn";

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

// a new position array counts as a move, and the cluster re-adds the pin, closing its popup
function Pin({
  lat,
  lng,
  ...props
}: { lat: number; lng: number } & Omit<ComponentProps<typeof Marker>, "position">) {
  const position = useMemo<[number, number]>(() => [lat, lng], [lat, lng]);
  return <Marker position={position} {...props} />;
}

// centre of an area circle, so approximate listings still cluster and can be clicked
const areaIcon = (active: boolean) =>
  L.divIcon({
    html: `<svg width="28" height="28" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
      <circle cx="14" cy="14" r="12" fill="var(${active ? "--foreground" : "--care"})" fill-opacity="0.55" stroke="var(--edge)" stroke-width="2" stroke-dasharray="4 3"/>
    </svg>`,
    className: "border-none bg-transparent",
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });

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
  const isTouch =
    L.Browser.mobile ||
    (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches);

  const areas = [
    ...new Map(
      resources
        // past a kilometre the circle says nothing, the dashed dot alone marks it
        .filter((r) => r.radius_m && r.radius_m <= 1000 && r.coordinates)
        .map((r) => [`${r.coordinates!.lat},${r.coordinates!.lng}`, r]),
    ).values(),
  ];

  const hover = (id: string | null) => {
    setHovered(id);
    onMarkerHover?.(id);
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="print:hidden">
        <LocationSearch
          onLocationFound={(loc) => onLocationFound?.(loc)}
          placeholder="Search for a location..."
        />
      </div>

      <Card
        variant="panel"
        role="region"
        aria-label="Interactive resource map"
        className={cn(
          "relative isolate min-h-0 w-full flex-1 overflow-hidden rounded-2xl print:break-inside-avoid",
          POPUP,
        )}
      >
        <div role="application" aria-label="Map view of resources" className="relative size-full">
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
            dragging={!isTouch}
            className="z-[1] size-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              maxZoom={19}
            />
            <ViewController center={mapCenter} zoom={mapCenter.zoom} />
            <MoveHandler onMapMove={onMapMove} />

            {/* one circle per spot, stacked ones would just get darker */}
            {areas.map((r) => (
              <Circle
                key={r.id}
                center={[r.coordinates!.lat, r.coordinates!.lng]}
                radius={r.radius_m!}
                interactive={false}
                pathOptions={{
                  color: "var(--edge)",
                  weight: 2,
                  dashArray: "6 4",
                  fillColor: "var(--care)",
                  fillOpacity: 0.2,
                }}
              />
            ))}

            {resources.length > 0 && (
              <MarkerClusterGroup
                chunkedLoading
                // phones drop pins at the very edge, which closes the popup that just panned there
                removeOutsideVisibleBounds={false}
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
                    <Pin
                      key={r.id}
                      title={r.name}
                      lat={r.coordinates.lat}
                      lng={r.coordinates.lng}
                      icon={r.radius_m ? areaIcon(active) : markerIcon(active)}
                      eventHandlers={{
                        // on touch the popup opens first, details come from its button
                        click: () => !isTouch && onResourceClick?.(r.id),
                        mouseover: () => hover(r.id),
                        mouseout: () => hover(null),
                      }}
                    >
                      <Popup>
                        <div className="flex min-w-48 flex-col gap-1">
                          <h4 className="line-clamp-2 text-base leading-tight font-bold">
                            {r.name}
                          </h4>
                          {!!r.rating && (
                            <p className="text-base font-bold">
                              ⭐ {r.rating} ({r.reviewCount || 0} reviews)
                            </p>
                          )}
                          {r.address && (
                            <p className="line-clamp-2 text-sm text-muted-foreground">
                              {r.address}
                            </p>
                          )}
                          {!!r.radius_m && <p className="text-sm font-bold">Approximate area</p>}
                          {r.verified && <Badge className="w-fit">✓ Verified</Badge>}
                          <button
                            type="button"
                            onClick={() => onResourceClick?.(r.id)}
                            className="mt-1 min-h-11 text-left font-bold underline underline-offset-4"
                          >
                            View details
                          </button>
                        </div>
                      </Popup>
                    </Pin>
                  );
                })}
              </MarkerClusterGroup>
            )}
          </MapContainer>
        </div>

        {ready && resources.length > 0 && (
          <div
            aria-live="polite"
            className="pointer-events-none absolute bottom-4 left-1/2 z-[1000] -translate-x-1/2 rounded-full border-2 border-edge bg-card px-4 py-1.5 text-base font-bold whitespace-nowrap print:hidden"
          >
            {resources.length} resource{resources.length !== 1 ? "s" : ""} in view
          </div>
        )}
      </Card>
    </div>
  );
}

// leaflet's popup is white by default, point it at the theme
const POPUP =
  "[&_.leaflet-popup-content-wrapper]:rounded-2xl [&_.leaflet-popup-content-wrapper]:border-2 [&_.leaflet-popup-content-wrapper]:border-edge [&_.leaflet-popup-content-wrapper]:bg-card [&_.leaflet-popup-content-wrapper]:text-card-foreground [&_.leaflet-popup-tip]:bg-card";
