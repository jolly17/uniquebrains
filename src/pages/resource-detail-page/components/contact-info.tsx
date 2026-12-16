import { TAP } from "@/lib/styles";
import { cn } from "@/lib/utils";

import { BODY_P } from "../constants";
import { type Resource } from "../types";

export function ContactInfo({ resource }: { resource: Resource }) {
  return (
    <div className="rounded-2xl bg-muted p-4 break-words sm:p-6">
      <p className={cn(BODY_P, "my-4")}>
        <strong>Address:</strong> {resource.address}, {resource.city}, {resource.state}{" "}
        {resource.zip_code}
      </p>
      {resource.phone && (
        <p className={cn(BODY_P, "my-4")}>
          <strong>Phone:</strong>{" "}
          <a
            href={`tel:${resource.phone}`}
            className={cn("font-medium text-primary underline underline-offset-4", TAP)}
          >
            {resource.phone}
          </a>
        </p>
      )}
      {resource.email && (
        <p className={cn(BODY_P, "my-4")}>
          <strong>Email:</strong>{" "}
          <a
            href={`mailto:${resource.email}`}
            className={cn("font-medium text-primary underline underline-offset-4", TAP)}
          >
            {resource.email}
          </a>
        </p>
      )}
      {resource.hours && (
        <p className={cn(BODY_P, "my-4 whitespace-pre-line")}>
          <strong>Hours:</strong> {resource.hours}
        </p>
      )}
      {resource.website && (
        <p className={cn(BODY_P, "my-4")}>
          <strong>Website:</strong>{" "}
          <a
            href={resource.website}
            target="_blank"
            rel="noopener noreferrer"
            className={cn("font-medium text-primary underline underline-offset-4", TAP)}
          >
            {resource.website}
          </a>
        </p>
      )}
    </div>
  );
}
