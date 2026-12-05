import { SealCheck, Star } from "@phosphor-icons/react";

import { PRESS } from "@/lib/styles";
import { cn } from "@/lib/utils";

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
  coordinates?: { lat: number; lng: number } | null;
};

type Props = {
  resource: Resource;
  onClick?: (id: string) => void;
  isHovered?: boolean;
  onHover?: () => void;
  onHoverEnd?: () => void;
};

export default function ResourceCard({ resource, onClick, isHovered, onHover, onHoverEnd }: Props) {
  const tags = resource.tags ?? [];
  const reviews = resource.review_count || 0;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`View details for ${resource.name}`}
      onClick={() => onClick?.(resource.id)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.(resource.id);
        }
      }}
      onMouseEnter={onHover}
      onMouseLeave={onHoverEnd}
      className={cn(
        PRESS,
        "flex h-full flex-col p-5 text-left",
        isHovered && "border-(--sec) bg-(--sec-tint)",
      )}
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <h3 className="m-0 flex-1 text-lg text-(--ink)">{resource.name}</h3>
        {resource.verified && (
          <span
            aria-label="Verified resource"
            className="rounded-lg border-[1.5px] border-(--color-success) bg-(--surface) px-2 py-1 text-[0.9375rem] font-bold whitespace-nowrap text-(--ink)"
          >
            <SealCheck
              weight="duotone"
              size={16}
              className="mr-1 inline align-[-2px]"
              aria-hidden
            />
            Verified
          </span>
        )}
      </div>

      <div className="mb-2 flex items-center gap-2">
        <span
          aria-label={`Rating: ${resource.rating} out of 5 stars`}
          className="flex items-center gap-1 font-bold text-(--ink)"
        >
          <Star weight="duotone" size={18} className="text-(--sun)" aria-hidden />
          {resource.rating}
        </span>
        <span aria-label={`${reviews} reviews`} className="text-(--muted-ink)">
          ({reviews} reviews)
        </span>
      </div>

      {!!resource.experienceYears && (
        <div
          aria-label={`${resource.experienceYears} years of experience`}
          className="mb-3 text-(--muted-ink)"
        >
          {resource.experienceYears} years experience
        </div>
      )}

      <div aria-label="Resource tags" className="mt-auto flex flex-wrap gap-2">
        {tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-full border-[1.5px] border-(--sec) bg-(--surface) px-3 py-1 text-[0.9375rem] font-bold text-(--ink)"
          >
            {tag}
          </span>
        ))}
        {tags.length > 3 && (
          <span
            aria-label={`${tags.length - 3} more tags`}
            className="text-[0.9375rem] text-(--muted-ink)"
          >
            +{tags.length - 3} more
          </span>
        )}
      </div>
    </div>
  );
}
