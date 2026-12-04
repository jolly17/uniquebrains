import { cn } from "@/lib/utils";

const SIZES = { small: "text-[1rem]", medium: "text-[1.25rem]", large: "text-[2rem]" };

const FILL = {
  full: "text-[#fbbf24]",
  half: "bg-[linear-gradient(90deg,#fbbf24_50%,#ddd_50%)] bg-clip-text text-transparent dark:bg-[linear-gradient(90deg,#fbbf24_50%,#4b5563_50%)]",
  empty: "text-[#d1d5db] dark:text-[#4b5563]",
};

type Props = {
  rating?: number | null;
  size?: keyof typeof SIZES;
  className?: string;
};

export default function StarRating({ rating = 0, size = "medium", className }: Props) {
  const r = rating ?? 0;

  return (
    <div className={cn("flex gap-1", className)} role="img" aria-label={`${r} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          aria-hidden="true"
          className={cn(
            "transition-colors duration-200",
            SIZES[size],
            FILL[r >= star ? "full" : r > star - 1 ? "half" : "empty"],
          )}
        >
          ★
        </span>
      ))}
    </div>
  );
}
