import { cn } from "@/lib/utils";

const SIZES = { small: "text-[1rem]", medium: "text-[1.25rem]", large: "text-[2rem]" };

type Props = {
  rating?: number | null;
  size?: keyof typeof SIZES;
  className?: string;
};

export default function StarRating({ rating = 0, size = "medium", className }: Props) {
  const r = rating ?? 0;

  return (
    <div className={cn("flex gap-0.5", className)} role="img" aria-label={`${r} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={cn("relative", SIZES[size], r >= star ? "text-(--sun)" : "text-(--line)")}
        >
          ★{/* half star: clip a filled star over the empty one */}
          {r < star && r > star - 1 && (
            <span className="absolute inset-y-0 left-0 w-1/2 overflow-hidden text-(--sun)">★</span>
          )}
        </span>
      ))}
    </div>
  );
}
