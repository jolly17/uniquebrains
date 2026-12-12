import { MILESTONES } from "@/data/milestones";
import { cn } from "@/lib/utils";

import { CARD } from "../constants";

export function GeocodingHelp() {
  return (
    <div
      className={cn(
        CARD,
        "h-fit lg:sticky lg:top-6",
        "[&_h4]:mt-6 [&_h4]:mb-2 [&_h4]:font-semibold [&_h4]:text-foreground",
        "[&_li]:mb-1 [&_p]:my-2 [&_p]:leading-relaxed [&_p]:text-muted-foreground [&_ul]:mt-2 [&_ul]:ml-6 [&_ul]:list-disc [&_ul]:text-muted-foreground",
      )}
    >
      <h3 className="mb-4 text-xl font-semibold text-foreground">About geocoding</h3>
      <p>
        You don&apos;t need to provide coordinates! The system automatically converts addresses to
        coordinates using geocoding services.
      </p>

      <h4>Required fields</h4>
      <ul>
        <li>
          <strong>milestone</strong> - Resource category (see valid milestones below)
        </li>
        <li>
          <strong>name</strong> - Resource name
        </li>
        <li>
          <strong>address</strong> - Street address (or &quot;Online&quot; for virtual services)
        </li>
        <li>City</li>
        <li>State/Province</li>
        <li>Postal code</li>
        <li>Country (2-letter code: US, IN, GB, etc.)</li>
      </ul>

      <h4>Online services</h4>
      <p>For virtual/online services with no physical location:</p>
      <ul>
        <li>Set address to &quot;Online&quot; or &quot;Virtual&quot;</li>
        <li>Provide the country code</li>
        <li>Leave city, state, zip_code empty</li>
      </ul>
      <h4>Geocoding provider</h4>
      <p>
        <strong>Nominatim (OpenStreetMap)</strong> - Free, no API key needed
      </p>
      <p className="text-sm italic">
        Rate limit: 1 request/second. Large uploads may take a few minutes.
      </p>

      <h4>Valid milestones</h4>
      <ul>
        {MILESTONES.map((m: { id: string; title: string }) => (
          <li key={m.id}>
            {m.id} - {m.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
