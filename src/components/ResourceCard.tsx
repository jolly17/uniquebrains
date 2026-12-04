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
        "cursor-pointer rounded-xl border-2 border-[#e5e7eb] bg-white p-6 transition-all duration-200 hover:-translate-y-1 hover:border-[#7c3aed] hover:shadow-[0_10px_20px_rgba(124,58,237,0.1)] focus:outline-2 focus:outline-offset-2 focus:outline-[#7c3aed] max-md:p-4 dark:border-[#374151] dark:bg-[#1f2937]",
        isHovered &&
          // the old .hovered rule came last, so it beat :hover too
          "-translate-y-0.5 border-[#7c3aed] shadow-[0_4px_12px_rgba(124,58,237,0.3)] hover:-translate-y-0.5 hover:shadow-[0_4px_12px_rgba(124,58,237,0.3)] dark:border-[#7c3aed]",
      )}
    >
      <div className="mb-3 flex items-start justify-between">
        <h3 className="m-0 flex-1 text-[1.1rem] font-bold text-[color:light-dark(#1f2937,#f9fafb)] max-md:text-[1rem]">
          {resource.name}
        </h3>
        {resource.verified && (
          <span
            aria-label="Verified resource"
            className="rounded-sm bg-[#10b981] px-2 py-1 text-[0.75rem] font-semibold whitespace-nowrap text-white"
          >
            ✓ Verified
          </span>
        )}
      </div>

      <div className="mb-2 flex items-center gap-2">
        <span
          aria-label={`Rating: ${resource.rating} out of 5 stars`}
          className="font-semibold text-[#f59e0b]"
        >
          ⭐ {resource.rating}
        </span>
        <span aria-label={`${reviews} reviews`} className="text-[0.9rem] text-[#6b7280]">
          ({reviews} reviews)
        </span>
      </div>

      {!!resource.experienceYears && (
        <div
          aria-label={`${resource.experienceYears} years of experience`}
          className="mb-3 text-[0.9rem] text-[#6b7280]"
        >
          📅 {resource.experienceYears} years experience
        </div>
      )}

      <div aria-label="Resource tags" className="flex flex-wrap gap-2">
        {tags.slice(0, 3).map((tag) => (
          <span
            key={tag}
            className="rounded-xl bg-[#f2efff] px-3 py-1 text-[0.85rem] font-medium text-[#7c3aed] dark:bg-[#312e81] dark:text-[#a78bfa]"
          >
            {tag}
          </span>
        ))}
        {tags.length > 3 && (
          <span
            aria-label={`${tags.length - 3} more tags`}
            className="text-[0.85rem] text-[#6b7280]"
          >
            +{tags.length - 3} more
          </span>
        )}
      </div>
    </div>
  );
}
