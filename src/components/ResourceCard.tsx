import type { IconifyIcon } from "@iconify/react";
import { CalendarDays, Star } from "lucide-react";

import Emoji from "@/components/Emoji";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TAP, TEXT_LINK } from "@/lib/styles";
import { cn } from "cn";

export type Resource = {
  id: string;
  name: string;
  description?: string;
  rating?: number | null;
  review_count?: number;
  reviewCount?: number;
  experienceYears?: number;
  tags?: string[];
  condition?: string[];
  verified?: boolean;
  distance?: number;
  address?: string;
  website?: string | null;
  coordinates?: { lat: number; lng: number } | null;
  country?: string;
  // set when we only know the neighbourhood
  radius_m?: number | null;
};

type Props = {
  resource: Resource;
  icon?: IconifyIcon;
  onClick?: (id: string) => void;
  isHovered?: boolean;
  onHover?: () => void;
  onHoverEnd?: () => void;
};

export default function ResourceCard({
  resource,
  icon,
  onClick,
  isHovered,
  onHover,
  onHoverEnd,
}: Props) {
  const tags = resource.tags ?? [];
  const reviews = resource.review_count || 0;

  return (
    <Card
      variant="panel"
      interactive
      asChild
      className={cn(
        "relative flex items-start gap-3 rounded-2xl border border-border/80 p-4 shadow-[0_2px_12px_rgb(0_0_0/0.05)] focus-within:bg-care hover:translate-x-0 hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgb(0_0_0/0.09)] active:translate-x-0 active:translate-y-[2px] active:shadow-none calm:shadow-none calm:hover:shadow-none focus-mode:shadow-none focus-mode:hover:shadow-none motion-reduce:hover:shadow-[0_2px_12px_rgb(0_0_0/0.05)] sm:gap-4 sm:p-5",
        isHovered && "bg-care",
      )}
    >
      <article onMouseEnter={onHover} onMouseLeave={onHoverEnd}>
        {icon && <Emoji icon={icon} size={40} />}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex min-w-0 items-start justify-between gap-3">
            {/* the after layer stretches the button over the whole card */}
            <Button
              type="button"
              onClick={() => onClick?.(resource.id)}
              aria-label={`View details for ${resource.name}`}
              variant="link"
              className="h-auto min-w-0 shrink justify-start p-0 text-left text-xl leading-tight font-bold break-words whitespace-normal after:absolute after:inset-0 after:content-['']"
            >
              {resource.name}
            </Button>
            {resource.verified && (
              <Badge aria-label="Verified resource" className="shrink-0">
                ✓ Verified
              </Badge>
            )}
          </div>

          {resource.address && (
            <p className="text-base text-muted-foreground">{resource.address}</p>
          )}
          {resource.description && <p className="line-clamp-3 text-base">{resource.description}</p>}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base empty:hidden">
            {reviews > 0 && (
              <>
                <span
                  aria-label={`Rating: ${resource.rating} out of 5 stars`}
                  className="font-bold"
                >
                  <Star className="inline size-4 fill-current text-amber-500" aria-hidden="true" />{" "}
                  {resource.rating}
                </span>
                <span aria-label={`${reviews} reviews`} className="text-muted-foreground">
                  ({reviews} reviews)
                </span>
              </>
            )}
            {!!resource.experienceYears && (
              <span
                aria-label={`${resource.experienceYears} years of experience`}
                className="text-muted-foreground"
              >
                <CalendarDays className="mr-1 inline size-4" aria-hidden="true" />
                {resource.experienceYears} years experience
              </span>
            )}
          </div>

          {(resource.website || resource.coordinates) && (
            <div className="relative z-10 flex flex-wrap gap-x-5 gap-y-1 text-base">
              {resource.website && (
                <a
                  href={resource.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(TEXT_LINK, TAP)}
                >
                  Website
                </a>
              )}
              {resource.coordinates && (
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${
                    resource.radius_m && resource.address
                      ? encodeURIComponent(resource.address)
                      : `${resource.coordinates.lat},${resource.coordinates.lng}`
                  }`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn(TEXT_LINK, TAP)}
                >
                  Get directions
                </a>
              )}
            </div>
          )}

          {tags.length > 0 && (
            <div aria-label="Resource tags" className="flex flex-wrap gap-2">
              {tags.slice(0, 3).map((tag) => (
                <Badge key={tag} variant="secondary" className="text-sm">
                  {tag}
                </Badge>
              ))}
              {tags.length > 3 && (
                <span
                  aria-label={`${tags.length - 3} more tags`}
                  className="text-sm text-muted-foreground"
                >
                  +{tags.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
      </article>
    </Card>
  );
}
