import { Button } from "@/components/ui/button";

import { type Resource } from "../types";

export function LocationSection({
  resource,
  coords,
}: {
  resource: Resource;
  coords: { lat: number; lng: number };
}) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold">Location</h2>
      {!!resource.radius_m && (
        <p className="mb-3 text-base">
          The exact spot isn't known, so this map shows the general area.
        </p>
      )}
      <div className="relative">
        {/* phones: the map ignores touch until opened, so swipes keep scrolling the page */}
        <iframe
          width="100%"
          height="300"
          scrolling="no"
          src={`https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.01},${coords.lat - 0.01},${coords.lng + 0.01},${coords.lat + 0.01}&layer=mapnik${resource.radius_m ? "" : `&marker=${coords.lat},${coords.lng}`}`}
          title="Resource location map"
          className="rounded-2xl border-0 max-sm:pointer-events-none"
        />
      </div>
      <Button asChild variant="link" className="mt-3 h-auto p-0 pointer-coarse:min-h-11">
        <a
          href={`https://www.google.com/maps/search/?api=1&query=${
            resource.radius_m
              ? encodeURIComponent(resource.address ?? "")
              : `${coords.lat},${coords.lng}`
          }`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Open map and get directions
        </a>
      </Button>
    </section>
  );
}
